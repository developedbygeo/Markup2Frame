use tauri::{AppHandle, Manager, State};

use super::launch::{mcp_launch, server_script, McpLaunch};
use super::workspace_config::add_server_to_workspace;
use crate::error::{AppError, AppResult, WorkspaceCode};
use crate::workspace::ActiveWorkspace;

const THIS_APP: &str = "Markup2Frame";
const RESOURCES: &str = "resources";

#[tauri::command]
pub fn mcp_launch_info(app: AppHandle) -> AppResult<McpLaunch> {
    launch_of_this_app(&app)
}

#[tauri::command]
pub fn mcp_add_to_workspace(app: AppHandle, active: State<'_, ActiveWorkspace>) -> AppResult<()> {
    add_server_to_workspace(&active.root()?, &launch_of_this_app(&app)?)
}

fn launch_of_this_app(app: &AppHandle) -> AppResult<McpLaunch> {
    let app_path = std::env::current_exe().map_err(|error| AppError::from_io(&error, THIS_APP))?;
    let resource_folder = app
        .path()
        .resource_dir()
        .map_err(|_| AppError::workspace(WorkspaceCode::NotFound, RESOURCES))?;

    Ok(mcp_launch(&app_path, &server_script(&resource_folder)))
}
