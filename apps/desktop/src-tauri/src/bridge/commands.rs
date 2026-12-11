use std::sync::Arc;

use serde::Serialize;
use tauri::State;

use super::state::{BridgeState, BridgeStatus};
use crate::error::{AppError, AppResult, BridgeCode};
use crate::pipeline::LastExtraction;
use crate::secrets::{regenerate_bridge_token, BridgeToken, Keychain};

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Published {
    pub etag: String,
    pub port: u16,
}

#[tauri::command]
pub fn bridge_token_get(bridge: State<'_, Arc<BridgeState>>) -> BridgeToken {
    bridge.token()
}

#[tauri::command]
pub fn bridge_token_regenerate(bridge: State<'_, Arc<BridgeState>>) -> BridgeToken {
    let token = regenerate_bridge_token(&Keychain);
    bridge.replace_token(token.clone());
    token
}

#[tauri::command]
pub fn bridge_status(bridge: State<'_, Arc<BridgeState>>) -> BridgeStatus {
    bridge.status()
}

#[tauri::command]
pub fn publish(
    bridge: State<'_, Arc<BridgeState>>,
    last_extraction: State<'_, LastExtraction>,
) -> AppResult<Published> {
    let port = bridge
        .port
        .ok_or_else(|| AppError::bridge(BridgeCode::PortsInUse))?;
    let tree = last_extraction
        .tree()
        .ok_or_else(|| AppError::bridge(BridgeCode::NothingToSend))?;

    let published = bridge.publish(tree, port);
    Ok(Published {
        etag: published.etag.clone(),
        port,
    })
}
