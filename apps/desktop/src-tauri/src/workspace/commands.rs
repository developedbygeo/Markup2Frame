use std::path::{Path, PathBuf};

use tauri::{AppHandle, Manager, State};

use super::files::{
    create_workspace, open_workspace, read_workspace_file, write_workspace_file, WorkspaceInfo,
};
use super::ActiveWorkspace;
use crate::error::{AppError, AppResult, WorkspaceCode};

const WORKSPACES_FOLDER_NAME: &str = "Markup2Frame";

#[tauri::command]
pub fn workspace_create(
    app: AppHandle,
    active: State<'_, ActiveWorkspace>,
    name: String,
    html: Option<String>,
) -> AppResult<WorkspaceInfo> {
    let workspace = create_workspace(&workspaces_folder(&app)?, &name, html.as_deref())?;
    active.open(PathBuf::from(&workspace.path));
    Ok(workspace)
}

#[tauri::command]
pub fn workspace_open(
    active: State<'_, ActiveWorkspace>,
    path: String,
) -> AppResult<WorkspaceInfo> {
    let workspace = open_workspace(Path::new(&path))?;
    active.open(PathBuf::from(&workspace.path));
    Ok(workspace)
}

#[tauri::command]
pub fn file_read(active: State<'_, ActiveWorkspace>, path: String) -> AppResult<String> {
    read_workspace_file(&active.root()?, &path)
}

#[tauri::command]
pub fn file_write(
    active: State<'_, ActiveWorkspace>,
    path: String,
    contents: String,
) -> AppResult<()> {
    write_workspace_file(&active.root()?, &path, &contents)
}

fn workspaces_folder(app: &AppHandle) -> AppResult<PathBuf> {
    app.path()
        .home_dir()
        .map(|home| home.join(WORKSPACES_FOLDER_NAME))
        .map_err(|_| AppError::workspace(WorkspaceCode::NotFound, "~"))
}
