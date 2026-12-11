mod error;
mod preview;
mod workspace;

use workspace::{ActiveWorkspace, WatchedWorkspace};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(ActiveWorkspace::default())
        .manage(WatchedWorkspace::default())
        .register_uri_scheme_protocol(preview::SCHEME, preview::handle)
        .invoke_handler(tauri::generate_handler![
            workspace::commands::workspace_create,
            workspace::commands::workspace_open,
            workspace::commands::file_read,
            workspace::commands::file_write,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Markup2Frame");
}
