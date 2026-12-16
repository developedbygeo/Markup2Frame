use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

use serde_json::Value;
use tauri::{AppHandle, Emitter, State};

use super::prompt::{layers_input, names_schema, INSTRUCTIONS, SCHEMA_NAME};
use super::rename::rename_layers;
use super::suggest::{suggest_names, NameSuggestion, NamingProgress, NamingRun};
use super::summary::{summarise_layers, LayerSummary};
use crate::error::{AppError, AppResult, LocalModelsCode};
use crate::llm::{complete_json, JsonRequest};
use crate::local_models::LocalEndpoint;
use crate::pipeline::LastExtraction;

const MAIN_WINDOW: &str = "main";
const PROGRESS_EVENT: &str = "layer-naming://progress";

#[derive(Default)]
pub struct LayerNamingCancellation {
    is_requested: Arc<AtomicBool>,
}

#[tauri::command]
pub async fn layer_names_suggest(
    app: AppHandle,
    last_extraction: State<'_, LastExtraction>,
    cancellation: State<'_, LayerNamingCancellation>,
    endpoint: Option<String>,
    model: String,
) -> AppResult<Vec<NameSuggestion>> {
    let endpoint = LocalEndpoint::parse(endpoint.as_deref())?;
    let origin = endpoint.origin().to_string();
    let tree = last_extraction
        .tree()
        .ok_or_else(|| AppError::local_models(LocalModelsCode::NothingToName, &origin))?;
    let is_cancel_requested = Arc::clone(&cancellation.is_requested);
    is_cancel_requested.store(false, Ordering::SeqCst);

    let naming = tauri::async_runtime::spawn_blocking(move || {
        let run = NamingRun {
            complete: |layers: &[LayerSummary]| {
                complete_json(
                    &endpoint,
                    &JsonRequest {
                        model: &model,
                        instructions: INSTRUCTIONS,
                        input: &layers_input(layers),
                        schema_name: SCHEMA_NAME,
                        schema: names_schema(),
                    },
                )
            },
            is_cancelled: || is_cancel_requested.load(Ordering::SeqCst),
            report_progress: |progress: NamingProgress| {
                let _ = app.emit_to(MAIN_WINDOW, PROGRESS_EVENT, progress);
            },
        };
        suggest_names(&summarise_layers(&tree), &run)
    });
    naming
        .await
        .map_err(|_| AppError::local_models(LocalModelsCode::NotRunning, origin))?
}

#[tauri::command]
pub fn layer_names_cancel(cancellation: State<'_, LayerNamingCancellation>) {
    cancellation.is_requested.store(true, Ordering::SeqCst);
}

#[tauri::command]
pub fn layer_names_apply(
    last_extraction: State<'_, LastExtraction>,
    names: HashMap<String, String>,
) -> AppResult<Value> {
    let mut tree = last_extraction
        .tree()
        .ok_or_else(|| AppError::local_models(LocalModelsCode::NothingToName, ""))?;

    rename_layers(&mut tree, &names);
    last_extraction.remember(tree.clone());
    Ok(tree)
}
