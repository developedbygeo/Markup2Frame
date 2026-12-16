mod address;
mod content_type;
mod overlay;
mod serve;

use tauri::http::{Request, Response};
use tauri::{Manager, Runtime, UriSchemeContext};

use crate::workspace::ActiveWorkspace;

pub use address::{is_workspace_url, PAGE_URL, SCHEME};
pub use serve::respond as serve_workspace_file;

pub fn handle<R: Runtime>(
    context: UriSchemeContext<'_, R>,
    request: Request<Vec<u8>>,
) -> Response<Vec<u8>> {
    let workspace_root = context.app_handle().state::<ActiveWorkspace>().root().ok();

    serve::respond(
        workspace_root.as_deref(),
        request.method(),
        request.uri().path(),
        overlay::is_preview_request(request.uri().query()),
    )
}
