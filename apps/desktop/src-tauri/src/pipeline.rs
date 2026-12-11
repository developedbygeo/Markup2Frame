use std::path::PathBuf;

use serde_json::Value;
use tauri::{AppHandle, Manager, State};

use crate::assets::{resolve_assets, AssetCache};
use crate::error::{AppError, AppResult, AssetCode};
use crate::render::{extract_page, Viewport};
use crate::validation::validate_design_tree;
use crate::workspace::ActiveWorkspace;

const ASSET_CACHE_FOLDER: &str = ".m2f/cache/assets";

#[tauri::command]
pub async fn extract(
    app: AppHandle,
    active: State<'_, ActiveWorkspace>,
    width: u32,
) -> AppResult<Value> {
    build_design_tree(&app, active.root()?, width).await
}

pub async fn build_design_tree(
    app: &AppHandle,
    workspace_root: PathBuf,
    width: u32,
) -> AppResult<Value> {
    let cache_folder = asset_cache_folder(app)?;
    let extraction = extract_page(app, Viewport::with_width(width)?).await?;

    let resolving = tauri::async_runtime::spawn_blocking(move || {
        let cache = AssetCache::in_folder(&cache_folder)?;
        let tree = resolve_assets(extraction, &workspace_root, &cache)?;
        validate_design_tree(&tree)?;
        Ok(tree)
    });
    resolving
        .await
        .map_err(|_| AppError::asset(AssetCode::CacheUnavailable, ASSET_CACHE_FOLDER))?
}

fn asset_cache_folder(app: &AppHandle) -> AppResult<PathBuf> {
    app.path()
        .home_dir()
        .map(|home| home.join(ASSET_CACHE_FOLDER))
        .map_err(|_| AppError::asset(AssetCode::CacheUnavailable, ASSET_CACHE_FOLDER))
}
