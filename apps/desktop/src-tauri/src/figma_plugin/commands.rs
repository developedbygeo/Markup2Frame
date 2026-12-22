use serde::Serialize;
use tauri::{AppHandle, Manager};

use super::install::{install_plugin, MANIFEST_FILE};
use super::reveal::reveal_folder;
use crate::error::{AppError, AppResult, WorkspaceCode};

const SHIPPED_PLUGIN_FOLDER: &str = "figma-plugin";
const APP_FOLDER_NAME: &str = "Markup2Frame";
const PLUGIN_FOLDER_NAME: &str = "Figma plugin";

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstalledPlugin {
    manifest_path: String,
    is_folder_shown: bool,
}

#[tauri::command]
pub fn figma_plugin_install(app: AppHandle) -> AppResult<InstalledPlugin> {
    let not_found = |what: &str| AppError::workspace(WorkspaceCode::NotFound, what);
    let shipped_folder = app
        .path()
        .resource_dir()
        .map_err(|_| not_found(SHIPPED_PLUGIN_FOLDER))?
        .join(SHIPPED_PLUGIN_FOLDER);
    let plugin_folder = app
        .path()
        .home_dir()
        .map_err(|_| not_found("~"))?
        .join(APP_FOLDER_NAME)
        .join(PLUGIN_FOLDER_NAME);

    install_plugin(&shipped_folder, &plugin_folder)?;

    Ok(InstalledPlugin {
        manifest_path: plugin_folder.join(MANIFEST_FILE).display().to_string(),
        is_folder_shown: reveal_folder(&plugin_folder),
    })
}
