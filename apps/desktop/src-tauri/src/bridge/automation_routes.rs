use std::sync::Arc;
use std::time::Duration;

use axum::body::Body;
use axum::extract::{DefaultBodyLimit, Path, State};
use axum::http::{Method, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use serde::Deserialize;
use serde_json::json;

use super::automation::{Automation, ExtractRequest, NewWorkspace, WorkspaceSummary};
use super::state::BridgeState;
use super::tree_store::TreeStore;
use super::tree_summary::summarise_tree;
use crate::error::{AppError, BridgeCode, WorkspaceCode};
use crate::preview::serve_workspace_file;

pub const ACK_TIMEOUT: Duration = Duration::from_secs(30);
const MAX_NEW_WORKSPACE_BYTES: usize = 2 * 1024 * 1024;

#[derive(Clone)]
pub struct AutomationRoutes {
    pub bridge: Arc<BridgeState>,
    pub automation: Arc<dyn Automation>,
    pub trees: Arc<TreeStore>,
    pub ack_timeout: Duration,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct PublishRequest {
    tree_id: String,
}

pub fn automation_router(routes: AutomationRoutes) -> Router {
    Router::new()
        .route(
            "/workspaces",
            get(list_workspaces)
                .post(create_workspace)
                .layer(DefaultBodyLimit::max(MAX_NEW_WORKSPACE_BYTES)),
        )
        .route("/workspaces/{workspace_id}/files/", get(workspace_page))
        .route(
            "/workspaces/{workspace_id}/files/{*path}",
            get(workspace_file),
        )
        .route("/extract", post(extract))
        .route("/trees/{tree_id}", get(stored_tree))
        .route("/publish", post(publish))
        .with_state(routes)
}

async fn list_workspaces(State(routes): State<AutomationRoutes>) -> Json<Vec<WorkspaceSummary>> {
    Json(routes.automation.workspaces())
}

async fn create_workspace(
    State(routes): State<AutomationRoutes>,
    Json(workspace): Json<NewWorkspace>,
) -> Response {
    match routes.automation.create_workspace(workspace) {
        Ok(created) => (StatusCode::CREATED, Json(created)).into_response(),
        Err(error) => (status_of(&error), Json(error)).into_response(),
    }
}

async fn workspace_page(
    State(routes): State<AutomationRoutes>,
    Path(workspace_id): Path<String>,
) -> Response {
    file_of(&routes, &workspace_id, "")
}

async fn workspace_file(
    State(routes): State<AutomationRoutes>,
    Path((workspace_id, path)): Path<(String, String)>,
) -> Response {
    file_of(&routes, &workspace_id, &path)
}

fn file_of(routes: &AutomationRoutes, workspace_id: &str, path: &str) -> Response {
    let Some(root) = routes.automation.workspace_root(workspace_id) else {
        let unknown_workspace = AppError::workspace(WorkspaceCode::UnknownId, workspace_id);
        return (StatusCode::NOT_FOUND, Json(unknown_workspace)).into_response();
    };
    let is_preview = false;
    serve_workspace_file(Some(&root), &Method::GET, path, is_preview).map(Body::from)
}

async fn stored_tree(
    State(routes): State<AutomationRoutes>,
    Path(tree_id): Path<String>,
) -> Response {
    match routes.trees.get(&tree_id) {
        Some(tree) => Json(tree).into_response(),
        None => unknown_tree(&tree_id),
    }
}

async fn extract(
    State(routes): State<AutomationRoutes>,
    Json(request): Json<ExtractRequest>,
) -> Response {
    match routes.automation.extract(request).await {
        Ok(tree) => {
            let tree_id = routes.trees.add(tree.clone());
            Json(summarise_tree(tree_id, &tree)).into_response()
        }
        Err(error) => (status_of(&error), Json(error)).into_response(),
    }
}

async fn publish(
    State(routes): State<AutomationRoutes>,
    Json(request): Json<PublishRequest>,
) -> Response {
    let Some(tree) = routes.trees.get(&request.tree_id) else {
        return unknown_tree(&request.tree_id);
    };
    let Some(port) = routes.bridge.port else {
        let ports_in_use = AppError::bridge(BridgeCode::PortsInUse);
        return (StatusCode::SERVICE_UNAVAILABLE, Json(ports_in_use)).into_response();
    };

    let published = routes.bridge.publish(tree, port);
    match routes
        .bridge
        .wait_for_ack(&published.etag, routes.ack_timeout)
        .await
    {
        Some(ack) => Json(json!({ "etag": published.etag, "ack": ack })).into_response(),
        None => failure(
            StatusCode::GATEWAY_TIMEOUT,
            "The design was sent, but the Figma plugin did not report back in time. Open the plugin in Figma, turn on auto-pull, and send again.",
        ),
    }
}

fn status_of(error: &AppError) -> StatusCode {
    let names_no_open_workspace = matches!(
        error,
        AppError::Workspace {
            code: WorkspaceCode::UnknownId | WorkspaceCode::NoneOpen,
            ..
        }
    );
    if names_no_open_workspace {
        StatusCode::NOT_FOUND
    } else {
        StatusCode::UNPROCESSABLE_ENTITY
    }
}

fn unknown_tree(tree_id: &str) -> Response {
    failure(
        StatusCode::NOT_FOUND,
        &format!("There is no design tree with the id \"{tree_id}\". Extract the page again."),
    )
}

fn failure(status: StatusCode, message: &str) -> Response {
    (status, Json(json!({ "message": message }))).into_response()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::bridge::automation::Pending;
    use crate::bridge::routes::automated_router;
    use crate::bridge::state::Ack;
    use crate::error::{AppResult, RenderCode};
    use crate::secrets::BridgeToken;
    use crate::workspace::paths::canonical_folder;
    use axum::body::Body;
    use axum::http::Request;
    use http_body_util::BodyExt;
    use serde_json::Value;
    use std::fs;
    use std::path::PathBuf;
    use std::sync::Mutex;
    use tempfile::TempDir;
    use tower::ServiceExt;

    const PORT: u16 = 48123;
    const TOKEN: &str = "test-token";
    const WORKSPACE_ID: &str = "ws-0123456789abcdef";
    const CREATED_WORKSPACE_ID: &str = "ws-fedcba9876543210";
    const TAKEN_NAME: &str = "Landing";
    const SHORT_WAIT: Duration = Duration::from_millis(50);

    struct FakeApp {
        workspace: TempDir,
        extract_requests: Mutex<Vec<ExtractRequest>>,
        created_workspaces: Mutex<Vec<NewWorkspace>>,
    }

    impl FakeApp {
        fn with_a_page() -> Self {
            let workspace = tempfile::tempdir().expect("temp dir");
            fs::create_dir_all(workspace.path().join("styles")).expect("folder");
            fs::write(workspace.path().join("index.html"), "<h1>Page</h1>").expect("page");
            fs::write(workspace.path().join("styles/site.css"), "h1 {}").expect("styles");

            Self {
                workspace,
                extract_requests: Mutex::default(),
                created_workspaces: Mutex::default(),
            }
        }
    }

    impl Automation for FakeApp {
        fn workspaces(&self) -> Vec<WorkspaceSummary> {
            vec![WorkspaceSummary {
                id: WORKSPACE_ID.to_string(),
                name: "Landing".to_string(),
            }]
        }

        fn workspace_root(&self, workspace_id: &str) -> Option<PathBuf> {
            let root = canonical_folder(self.workspace.path()).ok()?;
            (workspace_id == WORKSPACE_ID).then_some(root)
        }

        fn create_workspace(&self, workspace: NewWorkspace) -> AppResult<WorkspaceSummary> {
            if workspace.name == TAKEN_NAME {
                return Err(AppError::workspace(
                    WorkspaceCode::AlreadyExists,
                    workspace.name,
                ));
            }
            let name = workspace.name.clone();
            self.created_workspaces
                .lock()
                .expect("lock")
                .push(workspace);

            Ok(WorkspaceSummary {
                id: CREATED_WORKSPACE_ID.to_string(),
                name,
            })
        }

        fn extract(&self, request: ExtractRequest) -> Pending<Value> {
            self.extract_requests
                .lock()
                .expect("lock")
                .push(request.clone());

            Box::pin(async move {
                if request.workspace_id != WORKSPACE_ID {
                    return Err(AppError::workspace(
                        WorkspaceCode::UnknownId,
                        request.workspace_id,
                    ));
                }
                if request.widths.is_empty() {
                    return Err(AppError::render(RenderCode::InvalidViewport, 0));
                }
                Ok(extracted_tree())
            })
        }
    }

    struct TestBridge {
        routes: AutomationRoutes,
        app: Arc<FakeApp>,
    }

    fn extracted_tree() -> Value {
        json!({
            "roots": [{ "id": "n1", "children": [{ "id": "n2" }] }],
            "warnings": [{ "code": "UNSUPPORTED_CSS", "message": "filter", "nodeId": "n2" }],
        })
    }

    fn bridge_on(port: Option<u16>) -> TestBridge {
        let token = BridgeToken {
            value: TOKEN.to_string(),
            is_saved: true,
        };
        let state = BridgeState::new(token, port, std::env::temp_dir(), Box::new(|_| {}));
        let app = Arc::new(FakeApp::with_a_page());

        TestBridge {
            routes: AutomationRoutes {
                bridge: Arc::new(state),
                automation: Arc::clone(&app) as Arc<dyn Automation>,
                trees: Arc::new(TreeStore::default()),
                ack_timeout: SHORT_WAIT,
            },
            app,
        }
    }

    fn bridge() -> TestBridge {
        bridge_on(Some(PORT))
    }

    fn local_tool(method: &str, path: &str) -> axum::http::request::Builder {
        Request::builder()
            .method(method)
            .uri(path)
            .header("host", format!("localhost:{PORT}"))
            .header("content-type", "application/json")
    }

    fn authorized(method: &str, path: &str) -> axum::http::request::Builder {
        local_tool(method, path).header("authorization", format!("Bearer {TOKEN}"))
    }

    async fn send(bridge: &TestBridge, request: Request<Body>) -> Response {
        automated_router(bridge.routes.clone(), PORT)
            .oneshot(request)
            .await
            .expect("the router always answers")
    }

    async fn post_json(bridge: &TestBridge, path: &str, body: Value) -> Response {
        let request = authorized("POST", path)
            .body(Body::from(body.to_string()))
            .expect("request");
        send(bridge, request).await
    }

    async fn json_of(response: Response) -> Value {
        let bytes = response
            .into_body()
            .collect()
            .await
            .expect("readable body")
            .to_bytes();
        serde_json::from_slice(&bytes).expect("json body")
    }

    async fn get(bridge: &TestBridge, path: &str) -> Response {
        let request = authorized("GET", path)
            .body(Body::empty())
            .expect("request");
        send(bridge, request).await
    }

    async fn text_of(response: Response) -> String {
        let bytes = response
            .into_body()
            .collect()
            .await
            .expect("readable body")
            .to_bytes();
        String::from_utf8_lossy(&bytes).into_owned()
    }

    async fn extract_tree_id(bridge: &TestBridge) -> String {
        let extraction = json!({ "workspaceId": WORKSPACE_ID, "widths": [1440] });
        let reply = json_of(post_json(bridge, "/extract", extraction).await).await;
        reply["treeId"].as_str().expect("tree id").to_string()
    }

    fn built_ack(etag: &str) -> Ack {
        Ack {
            tree_etag: Some(etag.to_string()),
            node_count: 2,
            warnings: Vec::new(),
            error: None,
        }
    }

    #[tokio::test]
    async fn lists_the_open_workspace_by_id_and_name_only() {
        let bridge = bridge();
        let request = authorized("GET", "/workspaces")
            .body(Body::empty())
            .expect("request");

        let response = send(&bridge, request).await;

        assert_eq!(response.status(), StatusCode::OK);
        assert_eq!(
            json_of(response).await,
            json!([{ "id": WORKSPACE_ID, "name": "Landing" }])
        );
    }

    #[tokio::test]
    async fn creates_a_workspace_from_html_and_answers_with_its_id() {
        let bridge = bridge();
        let workspace = json!({ "name": "Pricing page", "html": "<h1>Pricing</h1>" });

        let response = post_json(&bridge, "/workspaces", workspace).await;

        assert_eq!(response.status(), StatusCode::CREATED);
        assert_eq!(
            json_of(response).await,
            json!({ "id": CREATED_WORKSPACE_ID, "name": "Pricing page" })
        );
        assert_eq!(
            bridge
                .app
                .created_workspaces
                .lock()
                .expect("lock")
                .as_slice(),
            [NewWorkspace {
                name: "Pricing page".to_string(),
                html: "<h1>Pricing</h1>".to_string(),
            }]
        );
    }

    #[tokio::test]
    async fn accepts_a_page_larger_than_the_usual_request_limit() {
        let bridge = bridge();
        let large_page = "<p>paragraph</p>".repeat(20_000);
        let workspace = json!({ "name": "Long page", "html": large_page });

        let response = post_json(&bridge, "/workspaces", workspace).await;

        assert_eq!(response.status(), StatusCode::CREATED);
    }

    #[tokio::test]
    async fn refuses_a_page_larger_than_the_new_workspace_limit() {
        let bridge = bridge();
        let too_large = "x".repeat(MAX_NEW_WORKSPACE_BYTES);
        let workspace = json!({ "name": "Huge page", "html": too_large });

        let response = post_json(&bridge, "/workspaces", workspace).await;

        assert_eq!(response.status(), StatusCode::PAYLOAD_TOO_LARGE);
        assert!(bridge
            .app
            .created_workspaces
            .lock()
            .expect("lock")
            .is_empty());
    }

    #[tokio::test]
    async fn reports_why_a_workspace_could_not_be_created() {
        let bridge = bridge();
        let workspace = json!({ "name": TAKEN_NAME, "html": "<h1>Page</h1>" });

        let response = post_json(&bridge, "/workspaces", workspace).await;

        assert_eq!(response.status(), StatusCode::UNPROCESSABLE_ENTITY);
        let reply = json_of(response).await;
        assert_eq!(reply["code"], "alreadyExists");
        assert!(reply["message"]
            .as_str()
            .is_some_and(|message| message.contains("Choose another name")));
    }

    #[tokio::test]
    async fn extracts_a_workspace_and_answers_with_a_summary() {
        let bridge = bridge();
        let extraction = json!({ "workspaceId": WORKSPACE_ID, "widths": [1440, 390] });

        let response = post_json(&bridge, "/extract", extraction).await;

        assert_eq!(response.status(), StatusCode::OK);
        let reply = json_of(response).await;
        assert!(reply["treeId"]
            .as_str()
            .is_some_and(|id| id.starts_with("tree-")));
        assert_eq!(
            reply["stats"],
            json!({ "rootCount": 1, "nodeCount": 2, "warningCount": 1 })
        );
        assert_eq!(reply["warnings"][0]["code"], "UNSUPPORTED_CSS");
        assert_eq!(
            bridge.app.extract_requests.lock().expect("lock").as_slice(),
            [ExtractRequest {
                workspace_id: WORKSPACE_ID.to_string(),
                widths: vec![1440, 390],
                smart_layout: false,
            }]
        );
    }

    #[tokio::test]
    async fn refuses_a_workspace_id_that_is_not_open() {
        let bridge = bridge();
        let extraction = json!({ "workspaceId": "ws-ffffffffffffffff", "widths": [1440] });

        let response = post_json(&bridge, "/extract", extraction).await;

        assert_eq!(response.status(), StatusCode::NOT_FOUND);
        assert_eq!(json_of(response).await["code"], "unknownId");
    }

    #[tokio::test]
    async fn has_no_way_to_name_a_folder_instead_of_a_workspace_id() {
        let bridge = bridge();
        let with_a_path = json!({ "path": "C:/Users/me/secrets", "widths": [1440] });

        let response = post_json(&bridge, "/extract", with_a_path).await;

        assert_eq!(response.status(), StatusCode::UNPROCESSABLE_ENTITY);
        assert!(bridge.app.extract_requests.lock().expect("lock").is_empty());
    }

    #[tokio::test]
    async fn reports_why_an_extraction_failed() {
        let bridge = bridge();
        let without_widths = json!({ "workspaceId": WORKSPACE_ID, "widths": [] });

        let response = post_json(&bridge, "/extract", without_widths).await;

        assert_eq!(response.status(), StatusCode::UNPROCESSABLE_ENTITY);
        let reply = json_of(response).await;
        assert_eq!(reply["kind"], "render");
        assert!(reply["message"]
            .as_str()
            .is_some_and(|text| !text.is_empty()));
    }

    #[tokio::test]
    async fn publishes_a_tree_and_answers_with_what_the_plugin_built() {
        let bridge = bridge();
        let tree_id = extract_tree_id(&bridge).await;
        let state = Arc::clone(&bridge.routes.bridge);
        let plugin = tokio::spawn(async move {
            loop {
                if let Some(published) = state.latest_tree() {
                    state.record_ack(built_ack(&published.etag));
                    return;
                }
                tokio::task::yield_now().await;
            }
        });

        let response = post_json(&bridge, "/publish", json!({ "treeId": tree_id })).await;
        plugin.await.expect("plugin finished");

        assert_eq!(response.status(), StatusCode::OK);
        let reply = json_of(response).await;
        assert_eq!(reply["ack"]["nodeCount"], 2);
        assert_eq!(reply["ack"]["treeEtag"], reply["etag"]);
    }

    #[tokio::test]
    async fn says_so_when_the_plugin_does_not_report_back() {
        let bridge = bridge();
        let tree_id = extract_tree_id(&bridge).await;

        let response = post_json(&bridge, "/publish", json!({ "treeId": tree_id })).await;

        assert_eq!(response.status(), StatusCode::GATEWAY_TIMEOUT);
        assert!(json_of(response).await["message"]
            .as_str()
            .is_some_and(|message| message.contains("auto-pull")));
        assert!(bridge.routes.bridge.latest_tree().is_some());
    }

    #[tokio::test]
    async fn ignores_a_report_about_another_tree() {
        let bridge = bridge();
        let tree_id = extract_tree_id(&bridge).await;
        bridge.routes.bridge.record_ack(built_ack("\"another\""));

        let response = post_json(&bridge, "/publish", json!({ "treeId": tree_id })).await;

        assert_eq!(response.status(), StatusCode::GATEWAY_TIMEOUT);
    }

    #[tokio::test]
    async fn refuses_to_publish_an_unknown_tree() {
        let bridge = bridge();

        let response = post_json(&bridge, "/publish", json!({ "treeId": "tree-missing" })).await;

        assert_eq!(response.status(), StatusCode::NOT_FOUND);
        assert!(bridge.routes.bridge.latest_tree().is_none());
    }

    #[tokio::test]
    async fn returns_a_stored_tree_by_its_id() {
        let bridge = bridge();
        let tree_id = extract_tree_id(&bridge).await;

        let response = get(&bridge, &format!("/trees/{tree_id}")).await;

        assert_eq!(response.status(), StatusCode::OK);
        assert_eq!(json_of(response).await, extracted_tree());
    }

    #[tokio::test]
    async fn has_no_tree_for_an_unknown_id() {
        let bridge = bridge();

        let response = get(&bridge, "/trees/tree-missing").await;

        assert_eq!(response.status(), StatusCode::NOT_FOUND);
    }

    #[tokio::test]
    async fn serves_the_page_and_files_of_a_workspace() {
        let bridge = bridge();
        let files = format!("/workspaces/{WORKSPACE_ID}/files");

        let page = get(&bridge, &format!("{files}/")).await;
        let styles = get(&bridge, &format!("{files}/styles/site.css")).await;

        assert_eq!(page.status(), StatusCode::OK);
        assert_eq!(
            page.headers()
                .get("content-type")
                .map(|value| value.as_bytes()),
            Some("text/html; charset=utf-8".as_bytes())
        );
        assert_eq!(text_of(page).await, "<h1>Page</h1>");
        assert_eq!(text_of(styles).await, "h1 {}");
    }

    #[tokio::test]
    async fn serves_no_file_from_outside_the_workspace_or_from_an_unknown_one() {
        let bridge = bridge();
        let outside = format!("/workspaces/{WORKSPACE_ID}/files/%2E%2E/secret.txt");
        let unknown_workspace = "/workspaces/ws-ffffffffffffffff/files/index.html";

        assert_eq!(get(&bridge, &outside).await.status(), StatusCode::FORBIDDEN);
        assert_eq!(
            get(&bridge, unknown_workspace).await.status(),
            StatusCode::NOT_FOUND
        );
    }

    #[tokio::test]
    async fn rejects_every_new_endpoint_without_the_token() {
        let bridge = bridge();
        let attempts = [
            ("GET", "/workspaces"),
            ("POST", "/workspaces"),
            ("GET", "/workspaces/ws-0123456789abcdef/files/index.html"),
            ("GET", "/trees/tree-0000000000000000"),
            ("POST", "/extract"),
            ("POST", "/publish"),
        ];

        for (method, path) in attempts {
            let request = local_tool(method, path)
                .body(Body::from("{}"))
                .expect("request");

            let response = send(&bridge, request).await;

            assert_eq!(response.status(), StatusCode::UNAUTHORIZED, "{path}");
        }
        assert!(bridge.app.extract_requests.lock().expect("lock").is_empty());
        assert!(bridge
            .app
            .created_workspaces
            .lock()
            .expect("lock")
            .is_empty());
    }

    #[tokio::test]
    async fn rejects_a_website_and_a_foreign_host_even_with_the_token() {
        let bridge = bridge();
        let extraction = json!({ "workspaceId": WORKSPACE_ID, "widths": [1440] }).to_string();
        let from_a_website = authorized("POST", "/extract")
            .header("origin", "https://evil.test")
            .body(Body::from(extraction.clone()))
            .expect("request");
        let under_another_host = Request::builder()
            .method("POST")
            .uri("/extract")
            .header("host", "evil.test")
            .header("content-type", "application/json")
            .header("authorization", format!("Bearer {TOKEN}"))
            .body(Body::from(extraction))
            .expect("request");

        for request in [from_a_website, under_another_host] {
            let response = send(&bridge, request).await;

            assert_eq!(response.status(), StatusCode::FORBIDDEN);
        }
        assert!(bridge.app.extract_requests.lock().expect("lock").is_empty());
    }
}
