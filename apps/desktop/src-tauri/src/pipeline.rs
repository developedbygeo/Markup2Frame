use std::path::PathBuf;
use std::sync::{Mutex, PoisonError};

use serde_json::Value;
use tauri::{AppHandle, Manager, State};

use crate::assets::{resolve_assets, AssetCache};
use crate::combine::{combine_viewport_trees, name_workspace, ViewportTree};
use crate::error::{AppError, AppResult, AssetCode};
use crate::render::{extract_page, ExtractionOptions, Viewport};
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

    pub fn remember(&self, tree: Value) {
        *self.tree.lock().unwrap_or_else(PoisonError::into_inner) = Some(tree);
    }
}

#[tauri::command]
pub async fn extract(
    app: AppHandle,
    active: State<'_, ActiveWorkspace>,
    last_extraction: State<'_, LastExtraction>,
    widths: Vec<u32>,
    smart_layout: bool,
) -> AppResult<Value> {
    let options = ExtractionOptions { smart_layout };
    let tree = build_design_tree(&app, active.root()?, &widths, options).await?;
    last_extraction.remember(tree.clone());
    Ok(tree)
}

pub async fn build_design_tree(
    app: &AppHandle,
    workspace_root: PathBuf,
    widths: &[u32],
    options: ExtractionOptions,
) -> AppResult<Value> {
    let viewports = Viewport::list(widths)?;
    let cache_folder = asset_cache_folder(app)?;

    let mut extractions = Vec::with_capacity(viewports.len());
    for viewport in viewports {
        extractions.push((viewport.width, extract_page(app, viewport, options).await?));
    }

    let resolving = tauri::async_runtime::spawn_blocking(move || {
        let cache = AssetCache::in_folder(&cache_folder)?;
        let viewport_trees = extractions
            .into_iter()
            .map(|(width, extraction)| {
                let tree = resolve_assets(extraction, &workspace_root, &cache)?;
                Ok(ViewportTree { width, tree })
            })
            .collect::<AppResult<Vec<_>>>()?;
        let mut tree = combine_viewport_trees(viewport_trees)?;
        name_workspace(&mut tree, &workspace_root);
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
