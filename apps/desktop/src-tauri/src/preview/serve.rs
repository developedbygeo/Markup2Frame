use std::fs;
use std::path::Path;

use percent_encoding::percent_decode_str;
use tauri::http::{Method, Response, StatusCode};

use super::content_type::content_type_for;
use super::overlay::with_inspect_overlay;
use crate::error::{AppError, WorkspaceCode};
use crate::workspace::paths::resolve_existing;

const DEFAULT_PAGE: &str = "index.html";
const HTML: &str = "text/html";
const PLAIN_TEXT: &str = "text/plain; charset=utf-8";

pub fn respond(
    workspace_root: Option<&Path>,
    method: &Method,
    url_path: &str,
    is_preview: bool,
) -> Response<Vec<u8>> {
    if method != Method::GET && method != Method::HEAD {
        return plain(StatusCode::METHOD_NOT_ALLOWED, "Only GET is supported.");
    }
    let Some(root) = workspace_root else {
        return plain(StatusCode::NOT_FOUND, "No workspace is open.");
    };
    let Ok(decoded_path) = percent_decode_str(url_path).decode_utf8() else {
        return plain(StatusCode::BAD_REQUEST, "The path is not valid UTF-8.");
    };

    let requested = decoded_path.trim_start_matches('/');
    let relative = if requested.is_empty() {
        DEFAULT_PAGE
    } else {
        requested
    };

    match resolve_existing(root, relative) {
        Ok(file) if file.is_file() => serve_file(&file, is_preview),
        Ok(_) => plain(StatusCode::NOT_FOUND, "Not found."),
        Err(error) => plain(status_for(&error), "Not found."),
    }
}

fn serve_file(file: &Path, is_preview: bool) -> Response<Vec<u8>> {
    let Ok(bytes) = fs::read(file) else {
        return plain(StatusCode::NOT_FOUND, "Not found.");
    };

    let content_type = content_type_for(file);
    let body = if is_preview && content_type.starts_with(HTML) {
        with_inspect_overlay(bytes)
    } else {
        bytes
    };
    response(StatusCode::OK, content_type, body)
}

fn status_for(error: &AppError) -> StatusCode {
    match error {
        AppError::Workspace {
            code: WorkspaceCode::OutsideRoot,
            ..
        } => StatusCode::FORBIDDEN,
        _ => StatusCode::NOT_FOUND,
    }
}

fn plain(status: StatusCode, message: &str) -> Response<Vec<u8>> {
    response(status, PLAIN_TEXT, message.as_bytes().to_vec())
}

fn response(status: StatusCode, content_type: &str, body: Vec<u8>) -> Response<Vec<u8>> {
    Response::builder()
        .status(status)
        .header("Content-Type", content_type)
        .header("Cache-Control", "no-store")
        .header("X-Content-Type-Options", "nosniff")
        .body(body)
        .expect("static headers are valid")
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::workspace::paths::canonical_folder;
    use std::path::PathBuf;
    use tempfile::TempDir;

    struct Workspace {
        _parent: TempDir,
        root: PathBuf,
    }

    fn workspace() -> Workspace {
        let parent = tempfile::tempdir().expect("temp dir");
        let root = parent.path().join("workspace");
        fs::create_dir_all(root.join("my assets")).expect("folders");
        fs::write(root.join("index.html"), "<p>page</p>").expect("page");
        fs::write(root.join("my assets/logo.svg"), "<svg/>").expect("asset");
        fs::write(parent.path().join("secret.txt"), "secret").expect("outside file");

        Workspace {
            root: canonical_folder(&root).expect("canonical root"),
            _parent: parent,
        }
    }

    fn get(workspace: &Workspace, url_path: &str) -> Response<Vec<u8>> {
        respond(Some(&workspace.root), &Method::GET, url_path, false)
    }

    fn get_for_preview(workspace: &Workspace, url_path: &str) -> Response<Vec<u8>> {
        respond(Some(&workspace.root), &Method::GET, url_path, true)
    }

    fn content_type(response: &Response<Vec<u8>>) -> &str {
        response.headers()["Content-Type"]
            .to_str()
            .expect("ascii header")
    }

    #[test]
    fn serves_the_page_for_the_root_path() {
        let workspace = workspace();

        let response = get(&workspace, "/");

        assert_eq!(response.status(), StatusCode::OK);
        assert_eq!(content_type(&response), "text/html; charset=utf-8");
        assert_eq!(response.body(), b"<p>page</p>");
    }

    #[test]
    fn adds_the_inspect_overlay_to_a_page_shown_in_the_preview() {
        let workspace = workspace();

        let response = get_for_preview(&workspace, "/index.html");

        assert!(response.body().starts_with(
            b"<p>page</p>
<script>"
        ));
    }

    #[test]
    fn leaves_other_preview_files_as_they_are() {
        let workspace = workspace();

        let response = get_for_preview(&workspace, "/my%20assets/logo.svg");

        assert_eq!(response.body(), b"<svg/>");
    }

    #[test]
    fn serves_a_file_whose_path_is_percent_encoded() {
        let workspace = workspace();

        let response = get(&workspace, "/my%20assets/logo.svg");

        assert_eq!(response.status(), StatusCode::OK);
        assert_eq!(content_type(&response), "image/svg+xml");
    }

    #[test]
    fn never_lets_the_browser_cache_or_sniff_a_response() {
        let workspace = workspace();

        let response = get(&workspace, "/index.html");

        assert_eq!(response.headers()["Cache-Control"], "no-store");
        assert_eq!(response.headers()["X-Content-Type-Options"], "nosniff");
    }

    #[test]
    fn refuses_paths_that_leave_the_workspace() {
        let workspace = workspace();
        let escaping_paths = [
            "/../secret.txt",
            "/%2e%2e/secret.txt",
            "/my%20assets/..%2f..%2fsecret.txt",
        ];

        for url_path in escaping_paths {
            let response = get(&workspace, url_path);

            assert_eq!(response.status(), StatusCode::FORBIDDEN, "{url_path}");
            assert_ne!(response.body(), b"secret");
        }
    }

    #[test]
    fn answers_not_found_for_missing_files_and_folders() {
        let workspace = workspace();

        assert_eq!(
            get(&workspace, "/missing.html").status(),
            StatusCode::NOT_FOUND
        );
        assert_eq!(
            get(&workspace, "/my%20assets").status(),
            StatusCode::NOT_FOUND
        );
    }

    #[test]
    fn answers_not_found_when_no_workspace_is_open() {
        let response = respond(None, &Method::GET, "/index.html", false);

        assert_eq!(response.status(), StatusCode::NOT_FOUND);
    }

    #[test]
    fn rejects_methods_that_could_change_something() {
        let workspace = workspace();

        let response = respond(Some(&workspace.root), &Method::POST, "/index.html", false);

        assert_eq!(response.status(), StatusCode::METHOD_NOT_ALLOWED);
    }

    #[test]
    fn rejects_a_path_that_is_not_utf8() {
        let workspace = workspace();

        assert_eq!(get(&workspace, "/%ff").status(), StatusCode::BAD_REQUEST);
    }
}
