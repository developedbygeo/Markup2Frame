mod assets;
mod bridge;
mod combine;
mod error;
mod local_models;
mod pipeline;
mod preview;
mod pty;
mod render;
mod secrets;
#[cfg(debug_assertions)]
mod smoke;
mod snapshots;
mod validation;
mod workspace;

use tauri::{Manager, WindowEvent};

use pipeline::LastExtraction;
use pty::Terminals;
use render::RenderQueue;
use workspace::{ActiveWorkspace, WatchedWorkspace};

const MAIN_WINDOW: &str = "main";

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .manage(ActiveWorkspace::default())
        .manage(WatchedWorkspace::default())
        .manage(RenderQueue::default())
        .manage(LastExtraction::default())
        .manage(Terminals::default())
        .register_uri_scheme_protocol(preview::SCHEME, preview::handle)
        .invoke_handler(tauri::generate_handler![
            workspace::commands::workspace_create,
            workspace::commands::workspace_open,
            workspace::commands::file_read,
            workspace::commands::file_write,
            snapshots::commands::snapshot_create,
            snapshots::commands::snapshot_list,
            snapshots::commands::snapshot_restore,
            pipeline::extract,
            bridge::commands::publish,
            bridge::commands::bridge_status,
            bridge::commands::bridge_token_get,
            bridge::commands::bridge_token_regenerate,
            pty::commands::pty_spawn,
            pty::commands::pty_write,
            pty::commands::pty_resize,
            pty::commands::pty_kill,
            pty::commands::pty_program_installed,
            local_models::local_models_list,
        ])
        .on_window_event(|window, event| {
            let main_window_closed =
                window.label() == MAIN_WINDOW && matches!(event, WindowEvent::Destroyed);
            if main_window_closed {
                window.state::<Terminals>().close_all();
            }
        })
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
