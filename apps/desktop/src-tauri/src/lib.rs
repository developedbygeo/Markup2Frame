mod assets;
mod bridge;
mod error;
mod pipeline;
mod preview;
mod render;
mod secrets;
#[cfg(debug_assertions)]
mod smoke;
mod validation;
mod workspace;

use tauri::Manager;

use pipeline::LastExtraction;
use render::RenderQueue;
use workspace::{ActiveWorkspace, WatchedWorkspace};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(ActiveWorkspace::default())
        .manage(WatchedWorkspace::default())
        .manage(RenderQueue::default())
        .manage(LastExtraction::default())
        .register_uri_scheme_protocol(preview::SCHEME, preview::handle)
        .invoke_handler(tauri::generate_handler![
            workspace::commands::workspace_create,
            workspace::commands::workspace_open,
            workspace::commands::file_read,
            workspace::commands::file_write,
            pipeline::extract,
            bridge::commands::publish,
            bridge::commands::bridge_status,
            bridge::commands::bridge_token_get,
            bridge::commands::bridge_token_regenerate,
        ])
        .setup(|app| {
            let asset_folder = pipeline::asset_cache_folder(app.handle())?;
            app.manage(bridge::start(app.handle(), asset_folder));

            #[cfg(debug_assertions)]
            smoke::run_if_requested(app.handle());
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Markup2Frame");
}
