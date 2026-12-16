use tauri::State;

use super::launch::{mcp_launch, server_script_in_repository, McpLaunch};
use super::workspace_config::add_server_to_workspace;
use crate::error::{AppError, AppResult};
use crate::workspace::ActiveWorkspace;

const THIS_APP: &str = "Markup2Frame";

#[tauri::command]
pub fn mcp_launch_info() -> AppResult<McpLaunch> {
    launch_of_this_app()
}

#[tauri::command]
pub fn mcp_add_to_workspace(active: State<'_, ActiveWorkspace>) -> AppResult<()> {
    add_server_to_workspace(&active.root()?, &launch_of_this_app()?)
}

fn launch_of_this_app() -> AppResult<McpLaunch> {
    let app_path = std::env::current_exe().map_err(|error| AppError::from_io(&error, THIS_APP))?;
    Ok(mcp_launch(
        &app_path,
        server_script_in_repository().as_deref(),
    ))
}
