use std::path::{Path, PathBuf};

use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager, State};

use super::archive::{export_workspace, import_workspace};
use super::files::{
    create_workspace, open_workspace, read_workspace_file, write_workspace_file, WorkspaceInfo,
};
use super::paths::absolute_folder;
use super::watcher::{WatchedWorkspace, WorkspaceWatcher};
use super::ActiveWorkspace;
use crate::error::{AppError, AppResult, WorkspaceCode};

const WORKSPACES_FOLDER_NAME: &str = "Markup2Frame";
const MAIN_WINDOW: &str = "main";
const CHANGED_EVENT: &str = "workspace://changed";
const OPENED_EVENT: &str = "workspace://opened";

#[derive(Clone, Serialize)]
struct WorkspaceChanged {
    paths: Vec<String>,
}

#[tauri::command]
pub fn workspace_create(
    app: AppHandle,
    name: String,
    html: Option<String>,
    folder: Option<String>,
) -> AppResult<WorkspaceInfo> {
    let workspaces_folder = match folder {
        Some(chosen) => absolute_folder(&chosen)?,
        None => default_workspaces_folder(&app)?,
    };
    let workspace = create_workspace(&workspaces_folder, &name, html.as_deref())?;
    activate(&app, workspace)
}

pub fn create_workspace_for_automation(
    app: &AppHandle,
    name: &str,
    html: &str,
) -> AppResult<WorkspaceInfo> {
    let created = create_workspace(&default_workspaces_folder(app)?, name, Some(html))?;
    let workspace = activate(app, created)?;
    let _ = app.emit_to(MAIN_WINDOW, OPENED_EVENT, workspace.clone());
    Ok(workspace)
}

#[tauri::command]
pub fn workspace_open(app: AppHandle, path: String) -> AppResult<WorkspaceInfo> {
    let workspace = open_workspace(Path::new(&path))?;
    activate(&app, workspace)
}

#[tauri::command]
pub fn workspace_export(active: State<'_, ActiveWorkspace>, archive: String) -> AppResult<()> {
    export_workspace(&active.root()?, &absolute_folder(&archive)?)
}

#[tauri::command]
pub fn workspace_import(
    app: AppHandle,
    archive: String,
    folder: Option<String>,
) -> AppResult<WorkspaceInfo> {
    let workspaces_folder = match folder {
        Some(chosen) => absolute_folder(&chosen)?,
        None => default_workspaces_folder(&app)?,
    };
    let workspace = import_workspace(&absolute_folder(&archive)?, &workspaces_folder)?;
    activate(&app, workspace)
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

fn activate(app: &AppHandle, workspace: WorkspaceInfo) -> AppResult<WorkspaceInfo> {
    let root = PathBuf::from(&workspace.path);
    let main_window = app.clone();
    let watcher = WorkspaceWatcher::start(&root, move |paths| {
        let _ = main_window.emit_to(MAIN_WINDOW, CHANGED_EVENT, WorkspaceChanged { paths });
    })?;

    app.state::<WatchedWorkspace>().replace(watcher);
    app.state::<ActiveWorkspace>().open(root);
    Ok(workspace)
}

fn default_workspaces_folder(app: &AppHandle) -> AppResult<PathBuf> {
    app.path()
        .home_dir()
        .map(|home| home.join(WORKSPACES_FOLDER_NAME))
        .map_err(|_| AppError::workspace(WorkspaceCode::NotFound, "~"))
}
