pub mod commands;

mod app_automation;
mod asset_files;
mod automation;
mod automation_routes;
mod cors;
mod guard;
mod published;
mod routes;
mod server;
mod state;
mod tree_store;
mod tree_summary;

use std::path::PathBuf;
use std::sync::Arc;

use tauri::{AppHandle, Emitter};

use crate::secrets::{load_or_create_bridge_token, Keychain};
use app_automation::AppAutomation;
use automation_routes::{AutomationRoutes, ACK_TIMEOUT};
use server::{bind_first_free_port, serve, PORTS};

pub use state::BridgeState;

const MAIN_WINDOW: &str = "main";
const ACK_EVENT: &str = "bridge://ack";

pub fn saved_token() -> String {
    load_or_create_bridge_token(&Keychain).value
}

pub fn start(app: &AppHandle, asset_folder: PathBuf) -> Arc<BridgeState> {
    let bound = bind_first_free_port(PORTS);
    let port = bound.as_ref().map(|bound| bound.port);

    let main_window = app.clone();
    let state = Arc::new(BridgeState::new(
        load_or_create_bridge_token(&Keychain),
        port,
        asset_folder,
        Box::new(move |ack| {
            let _ = main_window.emit_to(MAIN_WINDOW, ACK_EVENT, ack.clone());
        }),
    ));

    if let Some(bound) = bound {
        let automation = AutomationRoutes {
            bridge: Arc::clone(&state),
            automation: Arc::new(AppAutomation::new(app)),
            trees: Arc::default(),
            ack_timeout: ACK_TIMEOUT,
        };
        let router = routes::automated_router(automation, bound.port);
        tauri::async_runtime::spawn(serve(bound.listener, router));
    }
    state
}
