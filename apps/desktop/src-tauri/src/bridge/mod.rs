pub mod commands;

mod asset_files;
mod cors;
mod guard;
mod published;
mod routes;
mod server;
mod state;

use std::path::PathBuf;
use std::sync::Arc;

use tauri::{AppHandle, Emitter};

use crate::secrets::{load_or_create_bridge_token, Keychain};
use server::{bind_first_free_port, serve, PORTS};

pub use state::BridgeState;

const MAIN_WINDOW: &str = "main";
const ACK_EVENT: &str = "bridge://ack";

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
        let router = routes::router(Arc::clone(&state), bound.port);
        tauri::async_runtime::spawn(serve(bound.listener, router));
    }
    state
}
