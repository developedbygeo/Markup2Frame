use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum WorkspaceCode {
    NoneOpen,
    NotFound,
    NotADirectory,
    AlreadyExists,
    InvalidName,
    FolderNotAbsolute,
    OutsideRoot,
    PermissionDenied,
    ReadWriteFailed,
    WatchFailed,
    SnapshotNotFound,
    UnknownId,
    McpConfigUnreadable,
    NotAWorkspaceArchive,
    ArchiveTooLarge,
}

pub fn workspace_message(code: WorkspaceCode, path: &str) -> String {
    match code {
        WorkspaceCode::NoneOpen => {
            "No workspace is open. Create a workspace or open a folder first.".to_string()
        }
        WorkspaceCode::NotFound => {
            format!("\"{path}\" does not exist. Check the path, or create it first.")
        }
        WorkspaceCode::NotADirectory => {
            format!("\"{path}\" is not a folder. Choose a folder to open as a workspace.")
        }
        WorkspaceCode::AlreadyExists => {
            format!("\"{path}\" already exists. Choose another name, or open that folder.")
        }
        WorkspaceCode::InvalidName => format!(
            "\"{path}\" cannot be used as a workspace name. Use letters, numbers, spaces, dashes and underscores."
        ),
        WorkspaceCode::FolderNotAbsolute => format!(
            "\"{path}\" is not a full folder path. Choose the workspaces folder with the Browse button in settings."
        ),
        WorkspaceCode::OutsideRoot => format!(
            "\"{path}\" is outside the workspace. Only files inside the workspace can be used."
        ),
        WorkspaceCode::PermissionDenied => format!(
            "Access to \"{path}\" was denied. Check the permissions of the file or folder."
        ),
        WorkspaceCode::ReadWriteFailed => format!(
            "\"{path}\" could not be read or written. Check that the disk is available and not full."
        ),
        WorkspaceCode::WatchFailed => format!(
            "Changes in \"{path}\" cannot be watched, so the preview would not update. Check that the folder still exists and try opening it again."
        ),
        WorkspaceCode::SnapshotNotFound => format!(
            "The snapshot \"{path}\" no longer exists. Choose another one from the list."
        ),
        WorkspaceCode::UnknownId => format!(
            "No open workspace has the id \"{path}\". Open the workspace in the app, then list the workspaces again."
        ),
        WorkspaceCode::NotAWorkspaceArchive => format!(
            "\"{path}\" is not a workspace exported from Markup2Frame. Choose a .zip file made with Export workspace."
        ),
        WorkspaceCode::ArchiveTooLarge => format!(
            "\"{path}\" is too large to import. A workspace can hold up to 20,000 files and 2 GB."
        ),
        WorkspaceCode::McpConfigUnreadable => format!(
            "\"{path}\" in this workspace is not a readable MCP configuration, so it was left as it is. Fix or remove the file and try again."
        ),
    }
}
