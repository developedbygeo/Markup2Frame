use std::path::PathBuf;
use std::sync::{Mutex, PoisonError};

use serde_json::Value;
use tauri::{AppHandle, Manager, State};

use crate::assets::{resolve_assets, AssetCache};
use crate::error::{AppError, AppResult, AssetCode};
use crate::render::{extract_page, Viewport};
use crate::validation::validate_design_tree;
use crate::workspace::ActiveWorkspace;

const ASSET_CACHE_FOLDER: &str = ".m2f/cache/assets";

#[derive(Default)]
pub struct LastExtraction {
    tree: Mutex<Option<Value>>,
}

impl LastExtraction {
    pub fn tree(&self) -> Option<Value> {
        self.tree
            .lock()
            .unwrap_or_else(PoisonError::into_inner)
            .clone()
    }

    fn remember(&self, tree: Value) {
        *self.tree.lock().unwrap_or_else(PoisonError::into_inner) = Some(tree);
    }
}

#[tauri::command]
pub async fn extract(
    app: AppHandle,
    active: State<'_, ActiveWorkspace>,
    last_extraction: State<'_, LastExtraction>,
    width: u32,
) -> AppResult<Value> {
    let tree = build_design_tree(&app, active.root()?, width).await?;
    last_extraction.remember(tree.clone());
    Ok(tree)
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

pub fn asset_cache_folder(app: &AppHandle) -> AppResult<PathBuf> {
    app.path()
        .home_dir()
        .map(|home| home.join(ASSET_CACHE_FOLDER))
        .map_err(|_| AppError::asset(AssetCode::CacheUnavailable, ASSET_CACHE_FOLDER))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn has_nothing_to_send_before_the_first_extraction() {
        assert_eq!(LastExtraction::default().tree(), None);
    }

    #[test]
    fn keeps_only_the_most_recent_tree() {
        let last_extraction = LastExtraction::default();

        last_extraction.remember(json!({ "version": "first" }));
        last_extraction.remember(json!({ "version": "second" }));

        assert_eq!(last_extraction.tree(), Some(json!({ "version": "second" })));
    }
}
