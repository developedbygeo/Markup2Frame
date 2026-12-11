use std::sync::Arc;

use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager, State};

use super::programs::is_program_installed;
use super::session::{PtySession, SessionListeners, TerminalSize};
use super::shell::default_shell;
use super::terminals::{TerminalId, Terminals};
use crate::bridge::BridgeState;
use crate::error::AppResult;
use crate::local_models::{agent_environment, LocalEndpoint};
use crate::workspace::ActiveWorkspace;

const MAIN_WINDOW: &str = "main";
const DATA_EVENT: &str = "pty://data";
const EXIT_EVENT: &str = "pty://exit";

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct TerminalData {
    id: TerminalId,
    data_base64: String,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct TerminalExit {
    id: TerminalId,
    exit_code: Option<u32>,
}

#[tauri::command]
pub fn pty_spawn(
    app: AppHandle,
    active: State<'_, ActiveWorkspace>,
    bridge: State<'_, Arc<BridgeState>>,
    terminals: State<'_, Terminals>,
    columns: u16,
    rows: u16,
    local_endpoint: Option<String>,
) -> AppResult<TerminalId> {
    let workspace_root = active.root()?;
    let id = terminals.reserve_id();

    let mut environment = vec![(
        "M2F_WORKSPACE".to_string(),
        workspace_root.display().to_string(),
    )];
    if let Some(port) = bridge.port {
        environment.push((
            "M2F_BRIDGE_URL".to_string(),
            format!("http://localhost:{port}"),
        ));
    }

    if let Some(address) = local_endpoint {
        let endpoint = LocalEndpoint::parse(Some(&address))?;
        environment.extend(agent_environment(&endpoint));
    }

    let session = PtySession::spawn(
        &default_shell(),
        &workspace_root,
        &environment,
        TerminalSize { columns, rows },
        listeners_for(&app, id),
    )?;
    terminals.add(id, session);
    Ok(id)
}

#[tauri::command]
pub fn pty_write(terminals: State<'_, Terminals>, id: TerminalId, data: String) -> AppResult<()> {
    terminals.write(id, data.as_bytes())
}

#[tauri::command]
pub fn pty_resize(
    terminals: State<'_, Terminals>,
    id: TerminalId,
    columns: u16,
    rows: u16,
) -> AppResult<()> {
    terminals.resize(id, TerminalSize { columns, rows })
}

#[tauri::command]
pub fn pty_kill(terminals: State<'_, Terminals>, id: TerminalId) {
    terminals.close(id);
}

#[tauri::command]
pub fn pty_program_installed(program: String) -> bool {
    is_program_installed(&program)
}

fn listeners_for(app: &AppHandle, id: TerminalId) -> SessionListeners {
    let output_window = app.clone();
    let exit_window = app.clone();

    SessionListeners {
        on_output: Box::new(move |bytes| {
            let payload = TerminalData {
                id,
                data_base64: STANDARD.encode(bytes),
            };
            let _ = output_window.emit_to(MAIN_WINDOW, DATA_EVENT, payload);
        }),
        on_exit: Box::new(move |exit_code| {
            exit_window.state::<Terminals>().close(id);
            let _ = exit_window.emit_to(MAIN_WINDOW, EXIT_EVENT, TerminalExit { id, exit_code });
        }),
    }
}
