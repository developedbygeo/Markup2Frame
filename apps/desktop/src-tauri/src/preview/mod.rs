mod content_type;
mod serve;

use tauri::http::{Request, Response};
use tauri::{Manager, Runtime, UriSchemeContext};

use crate::workspace::ActiveWorkspace;

pub const SCHEME: &str = "m2f";

pub fn handle<R: Runtime>(
    context: UriSchemeContext<'_, R>,
    request: Request<Vec<u8>>,
) -> Response<Vec<u8>> {
    let workspace_root = context.app_handle().state::<ActiveWorkspace>().root().ok();

    serve::respond(
        workspace_root.as_deref(),
        request.method(),
        request.uri().path(),
    )
}
