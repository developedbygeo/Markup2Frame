mod agent_environment;
mod client;
mod endpoint;
mod model_list;

use crate::error::{AppError, AppResult, LocalModelsCode};
use model_list::LocalModel;

pub use agent_environment::agent_environment;
pub use endpoint::LocalEndpoint;

#[tauri::command]
pub async fn local_models_list(endpoint: Option<String>) -> AppResult<Vec<LocalModel>> {
    let endpoint = LocalEndpoint::parse(endpoint.as_deref())?;
    let origin = endpoint.origin().to_string();

    tauri::async_runtime::spawn_blocking(move || client::fetch_models(&endpoint))
        .await
        .map_err(|_| AppError::local_models(LocalModelsCode::NotRunning, origin))?
}
