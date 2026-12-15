use std::time::{SystemTime, UNIX_EPOCH};

use tauri::State;

use super::restore::restore_snapshot;
use super::store::{list_snapshots, save_snapshot, Snapshot};
use crate::error::{AppError, AppResult, WorkspaceCode};
use crate::workspace::ActiveWorkspace;

const SNAPSHOTS_FOLDER: &str = ".m2f/snapshots";

#[tauri::command]
pub async fn snapshot_create(active: State<'_, ActiveWorkspace>) -> AppResult<()> {
    let root = active.root()?;
    run_blocking(move || save_snapshot(&root, milliseconds_since_epoch()).map(|_| ())).await
}

#[tauri::command]
pub async fn snapshot_list(active: State<'_, ActiveWorkspace>) -> AppResult<Vec<Snapshot>> {
    let root = active.root()?;
    run_blocking(move || list_snapshots(&root)).await
}

#[tauri::command]
pub async fn snapshot_restore(active: State<'_, ActiveWorkspace>, id: String) -> AppResult<()> {
    let root = active.root()?;
    run_blocking(move || restore_snapshot(&root, &id, milliseconds_since_epoch())).await
}

async fn run_blocking<Output: Send + 'static>(
    work: impl FnOnce() -> AppResult<Output> + Send + 'static,
) -> AppResult<Output> {
    tauri::async_runtime::spawn_blocking(work)
        .await
        .map_err(|_| AppError::workspace(WorkspaceCode::ReadWriteFailed, SNAPSHOTS_FOLDER))?
}

fn milliseconds_since_epoch() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|elapsed| u64::try_from(elapsed.as_millis()).unwrap_or(u64::MAX))
        .unwrap_or(0)
}
