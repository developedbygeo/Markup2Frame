mod assets;
mod error;
mod pipeline;
mod preview;
mod render;
#[cfg(debug_assertions)]
mod smoke;
mod validation;
mod workspace;

use render::RenderQueue;
use workspace::{ActiveWorkspace, WatchedWorkspace};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(ActiveWorkspace::default())
        .manage(WatchedWorkspace::default())
        .manage(RenderQueue::default())
        .register_uri_scheme_protocol(preview::SCHEME, preview::handle)
        .invoke_handler(tauri::generate_handler![
            workspace::commands::workspace_create,
            workspace::commands::workspace_open,
            workspace::commands::file_read,
            workspace::commands::file_write,
            pipeline::extract,
        ])
        .setup(|_app| {
            #[cfg(debug_assertions)]
            smoke::run_if_requested(_app.handle());
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Markup2Frame");
}
