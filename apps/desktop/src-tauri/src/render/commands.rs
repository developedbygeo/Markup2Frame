use serde_json::Value;
use tauri::{AppHandle, State};

use super::extract::extract_page;
use super::viewport::Viewport;
use crate::error::AppResult;
use crate::workspace::ActiveWorkspace;

#[tauri::command]
pub async fn extract(
    app: AppHandle,
    active: State<'_, ActiveWorkspace>,
    width: u32,
) -> AppResult<Value> {
    active.root()?;
    extract_page(&app, Viewport::with_width(width)?).await
}
