use std::fs;
use std::sync::Arc;

use axum::extract::{DefaultBodyLimit, Path, Request, State};
use axum::http::header::{CACHE_CONTROL, CONTENT_TYPE, ETAG, IF_NONE_MATCH};
use axum::http::{HeaderMap, Method, StatusCode};
use axum::middleware::{from_fn_with_state, Next};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use serde_json::{json, Value};

use super::asset_files::find_asset_file;
use super::automation_routes::{automation_router, AutomationRoutes};
use super::cors::with_cors;
use super::guard::{check_host_and_origin, check_token};
use super::state::{Ack, BridgeState};

const MAX_REQUEST_BYTES: usize = 64 * 1024;
const JSON: &str = "application/json";
const NEVER_CHANGES: &str = "private, max-age=31536000, immutable";

type Bridge = Arc<BridgeState>;

#[cfg(test)]
pub fn router(state: Bridge, port: u16) -> Router {
    guarded(plugin_router(Arc::clone(&state)), state, port)
}

pub fn automated_router(automation: AutomationRoutes, port: u16) -> Router {
    let state = Arc::clone(&automation.bridge);
    let routes = plugin_router(Arc::clone(&state)).merge(automation_router(automation));

    guarded(routes, state, port)
}

fn plugin_router(state: Bridge) -> Router {
    Router::new()
        .route("/health", get(health))
        .route("/trees/latest", get(latest_tree))
        .route("/assets/{digest}", get(asset))
        .route("/ack", post(acknowledge))
        .with_state(state)
}

fn guarded(routes: Router, state: Bridge, port: u16) -> Router {
    routes
        .layer(DefaultBodyLimit::max(MAX_REQUEST_BYTES))
        .layer(from_fn_with_state((state, port), guard))
}

async fn guard(
    State((state, port)): State<(Bridge, u16)>,
    request: Request,
    next: Next,
) -> Response {
    if check_host_and_origin(request.headers(), port).is_err() {
        return (StatusCode::FORBIDDEN, "This request is not allowed.").into_response();
    }
    if request.method() == Method::OPTIONS {
        return with_cors(StatusCode::NO_CONTENT.into_response());
    }
    if check_token(request.headers(), &state.token().value).is_err() {
        let rejection = (
            StatusCode::UNAUTHORIZED,
            "The token was rejected. Copy the current token from the app's settings.",
        );
        return with_cors(rejection.into_response());
    }

    state.mark_plugin_seen();
    with_cors(next.run(request).await)
}

async fn health() -> Json<Value> {
    Json(json!({ "ok": true, "version": env!("CARGO_PKG_VERSION") }))
}

async fn latest_tree(State(state): State<Bridge>, headers: HeaderMap) -> Response {
    let Some(published) = state.latest_tree() else {
        return (StatusCode::NOT_FOUND, "No design has been sent yet.").into_response();
    };

    let already_has_it = headers
        .get(IF_NONE_MATCH)
        .is_some_and(|known| known.as_bytes() == published.etag.as_bytes());
    if already_has_it {
        return (StatusCode::NOT_MODIFIED, [(ETAG, published.etag.clone())]).into_response();
    }

    (
        [
            (CONTENT_TYPE, JSON.to_string()),
            (ETAG, published.etag.clone()),
        ],
        published.body.clone(),
    )
        .into_response()
}

async fn asset(State(state): State<Bridge>, Path(digest): Path<String>) -> Response {
    let stored = find_asset_file(&state.asset_folder, &digest)
        .and_then(|file| fs::read(&file.path).ok().map(|bytes| (file.mime, bytes)));

    match stored {
        Some((mime, bytes)) => (
            [(CONTENT_TYPE, mime), (CACHE_CONTROL, NEVER_CHANGES)],
            bytes,
        )
            .into_response(),
        None => (StatusCode::NOT_FOUND, "No such image.").into_response(),
    }
}

async fn acknowledge(State(state): State<Bridge>, Json(ack): Json<Ack>) -> StatusCode {
    state.record_ack(ack);
    StatusCode::NO_CONTENT
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::secrets::BridgeToken;
    use axum::body::Body;
    use http_body_util::BodyExt;
    use std::path::Path as FilePath;
    use std::sync::Mutex;
    use tempfile::TempDir;
    use tower::ServiceExt;

    const PORT: u16 = 48123;
    const TOKEN: &str = "test-token";
    const DIGEST: &str = "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824";

    struct TestBridge {
        state: Bridge,
        acks: Arc<Mutex<Vec<Ack>>>,
        asset_folder: TempDir,
    }

    fn bridge() -> TestBridge {
        let asset_folder = tempfile::tempdir().expect("temp dir");
        let acks = Arc::new(Mutex::new(Vec::new()));
        let recorded = Arc::clone(&acks);
        let token = BridgeToken {
            value: TOKEN.to_string(),
            is_saved: true,
        };
        let state = BridgeState::new(
            token,
            Some(PORT),
            asset_folder.path().to_path_buf(),
            Box::new(move |ack| recorded.lock().expect("lock").push(ack.clone())),
        );

        TestBridge {
            state: Arc::new(state),
            acks,
            asset_folder,
        }
    }

    fn request(method: &str, path: &str) -> axum::http::request::Builder {
        Request::builder()
            .method(method)
            .uri(path)
            .header("host", format!("localhost:{PORT}"))
            .header("origin", "null")
    }

    fn authorized(method: &str, path: &str) -> axum::http::request::Builder {
        request(method, path).header("authorization", format!("Bearer {TOKEN}"))
    }

    async fn send(bridge: &TestBridge, request: Request<Body>) -> Response {
        router(Arc::clone(&bridge.state), PORT)
            .oneshot(request)
            .await
            .expect("the router always answers")
    }

    async fn get(bridge: &TestBridge, path: &str) -> Response {
        send(
            bridge,
            authorized("GET", path)
                .body(Body::empty())
                .expect("request"),
        )
        .await
    }

    async fn body_of(response: Response) -> Vec<u8> {
        response
            .into_body()
            .collect()
            .await
            .expect("readable body")
            .to_bytes()
            .to_vec()
    }

    fn header<'a>(response: &'a Response, name: &str) -> Option<&'a str> {
        response
            .headers()
            .get(name)
            .and_then(|value| value.to_str().ok())
    }

    fn store_asset(folder: &FilePath, bytes: &[u8]) {
        fs::write(folder.join(format!("{DIGEST}.png")), bytes).expect("asset");
    }

    #[tokio::test]
    async fn answers_health_checks_from_the_plugin() {
        let bridge = bridge();

        let response = get(&bridge, "/health").await;

        assert_eq!(response.status(), StatusCode::OK);
        assert_eq!(
            header(&response, "access-control-allow-origin"),
            Some("null")
        );
        let body: Value = serde_json::from_slice(&body_of(response).await).expect("json");
        assert_eq!(body["ok"], true);
    }

    #[tokio::test]
    async fn rejects_a_request_without_the_token_but_lets_the_plugin_read_why() {
        let bridge = bridge();
        let without_token = request("GET", "/health")
            .body(Body::empty())
            .expect("request");

        let response = send(&bridge, without_token).await;

        assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
        assert_eq!(
            header(&response, "access-control-allow-origin"),
            Some("null")
        );
        assert_eq!(bridge.state.status().last_seen_at, None);
    }

    #[tokio::test]
    async fn rejects_a_website_even_when_it_has_the_token() {
        let bridge = bridge();
        let from_website = Request::builder()
            .uri("/trees/latest")
            .header("host", format!("localhost:{PORT}"))
            .header("origin", "https://evil.test")
            .header("authorization", format!("Bearer {TOKEN}"))
            .body(Body::empty())
            .expect("request");

        let response = send(&bridge, from_website).await;

        assert_eq!(response.status(), StatusCode::FORBIDDEN);
        assert_eq!(header(&response, "access-control-allow-origin"), None);
    }

    #[tokio::test]
    async fn rejects_a_request_that_reached_it_under_another_host_name() {
        let bridge = bridge();
        let rebound = Request::builder()
            .uri("/health")
            .header("host", "evil.test:48123")
            .header("authorization", format!("Bearer {TOKEN}"))
            .body(Body::empty())
            .expect("request");

        assert_eq!(send(&bridge, rebound).await.status(), StatusCode::FORBIDDEN);
    }

    #[tokio::test]
    async fn answers_the_preflight_that_cannot_carry_a_token() {
        let bridge = bridge();
        let preflight = request("OPTIONS", "/trees/latest")
            .header("access-control-request-method", "GET")
            .header("access-control-request-headers", "authorization")
            .body(Body::empty())
            .expect("request");

        let response = send(&bridge, preflight).await;

        assert_eq!(response.status(), StatusCode::NO_CONTENT);
        assert_eq!(
            header(&response, "access-control-allow-headers"),
            Some("authorization, content-type, if-none-match")
        );
    }

    #[tokio::test]
    async fn has_no_tree_before_anything_was_sent() {
        let bridge = bridge();

        assert_eq!(
            get(&bridge, "/trees/latest").await.status(),
            StatusCode::NOT_FOUND
        );
    }

    #[tokio::test]
    async fn serves_the_latest_tree_with_an_etag() {
        let bridge = bridge();
        let published = bridge.state.publish(json!({ "version": "0.1.0" }), PORT);

        let response = get(&bridge, "/trees/latest").await;

        assert_eq!(response.status(), StatusCode::OK);
        assert_eq!(header(&response, "etag"), Some(published.etag.as_str()));
        assert_eq!(header(&response, "content-type"), Some(JSON));
        assert_eq!(body_of(response).await, published.body.as_bytes());
    }

    #[tokio::test]
    async fn answers_not_modified_when_the_plugin_already_has_the_tree() {
        let bridge = bridge();
        let published = bridge.state.publish(json!({ "version": "0.1.0" }), PORT);
        let conditional = authorized("GET", "/trees/latest")
            .header("if-none-match", &published.etag)
            .body(Body::empty())
            .expect("request");

        let response = send(&bridge, conditional).await;

        assert_eq!(response.status(), StatusCode::NOT_MODIFIED);
        assert!(body_of(response).await.is_empty());
    }

    #[tokio::test]
    async fn serves_a_stored_image() {
        let bridge = bridge();
        store_asset(bridge.asset_folder.path(), b"png bytes");

        let response = get(&bridge, &format!("/assets/{DIGEST}")).await;

        assert_eq!(response.status(), StatusCode::OK);
        assert_eq!(header(&response, "content-type"), Some("image/png"));
        assert_eq!(body_of(response).await, b"png bytes");
    }

    #[tokio::test]
    async fn serves_nothing_for_a_path_that_is_not_an_image_digest() {
        let bridge = bridge();
        store_asset(bridge.asset_folder.path(), b"png bytes");

        for path in ["/assets/..%2Fsecret", "/assets/unknown", "/elsewhere"] {
            assert_eq!(
                get(&bridge, path).await.status(),
                StatusCode::NOT_FOUND,
                "{path}"
            );
        }
    }

    #[tokio::test]
    async fn records_what_the_plugin_built() {
        let bridge = bridge();
        let report =
            json!({ "treeEtag": "\"abc\"", "nodeCount": 42, "warnings": ["FONT_FALLBACK"] });
        let acknowledgement = authorized("POST", "/ack")
            .header("content-type", JSON)
            .body(Body::from(report.to_string()))
            .expect("request");

        let response = send(&bridge, acknowledgement).await;

        let expected = Ack {
            tree_etag: Some("\"abc\"".to_string()),
            node_count: 42,
            warnings: vec!["FONT_FALLBACK".to_string()],
            error: None,
        };
        assert_eq!(response.status(), StatusCode::NO_CONTENT);
        assert_eq!(
            bridge.acks.lock().expect("lock").as_slice(),
            std::slice::from_ref(&expected)
        );
        assert_eq!(bridge.state.status().last_ack, Some(expected));
    }

    #[tokio::test]
    async fn refuses_a_report_that_is_too_large() {
        let bridge = bridge();
        let oversized = authorized("POST", "/ack")
            .header("content-type", JSON)
            .body(Body::from(vec![b' '; MAX_REQUEST_BYTES + 1]))
            .expect("request");

        let response = send(&bridge, oversized).await;

        assert_eq!(response.status(), StatusCode::PAYLOAD_TOO_LARGE);
        assert!(bridge.acks.lock().expect("lock").is_empty());
    }

    #[tokio::test]
    async fn remembers_when_the_plugin_was_last_seen() {
        let bridge = bridge();

        get(&bridge, "/health").await;

        assert!(bridge.state.status().last_seen_at.is_some());
    }

    #[tokio::test]
    async fn rejects_the_old_token_after_it_was_regenerated() {
        let bridge = bridge();
        bridge.state.replace_token(BridgeToken {
            value: "new-token".to_string(),
            is_saved: true,
        });

        assert_eq!(
            get(&bridge, "/health").await.status(),
            StatusCode::UNAUTHORIZED
        );
    }
}
