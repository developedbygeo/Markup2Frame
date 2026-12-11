use std::io;

use serde::ser::SerializeStruct;
use serde::{Serialize, Serializer};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum WorkspaceCode {
    NoneOpen,
    NotFound,
    NotADirectory,
    AlreadyExists,
    InvalidName,
    OutsideRoot,
    PermissionDenied,
    ReadWriteFailed,
    WatchFailed,
}

#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
pub enum AppError {
    #[error("{}", workspace_message(*.code, .path))]
    Workspace { code: WorkspaceCode, path: String },
}

pub type AppResult<T> = Result<T, AppError>;

impl AppError {
    pub fn workspace(code: WorkspaceCode, path: impl Into<String>) -> Self {
        Self::Workspace {
            code,
            path: path.into(),
        }
    }

    pub fn from_io(error: &io::Error, path: impl Into<String>) -> Self {
        let code = match error.kind() {
            io::ErrorKind::NotFound => WorkspaceCode::NotFound,
            io::ErrorKind::PermissionDenied => WorkspaceCode::PermissionDenied,
            io::ErrorKind::AlreadyExists => WorkspaceCode::AlreadyExists,
            _ => WorkspaceCode::ReadWriteFailed,
        };
        Self::workspace(code, path)
    }
}

impl Serialize for AppError {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        match self {
            Self::Workspace { code, path } => {
                let mut fields = serializer.serialize_struct("AppError", 4)?;
                fields.serialize_field("kind", "workspace")?;
                fields.serialize_field("code", code)?;
                fields.serialize_field("message", &self.to_string())?;
                fields.serialize_field("path", path)?;
                fields.end()
            }
        }
    }
}

fn workspace_message(code: WorkspaceCode, path: &str) -> String {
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
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn serializes_kind_code_message_and_path() {
        let error = AppError::workspace(WorkspaceCode::OutsideRoot, "../secret.txt");

        let json = serde_json::to_value(&error).expect("serializable");

        assert_eq!(json["kind"], "workspace");
        assert_eq!(json["code"], "outsideRoot");
        assert_eq!(json["path"], "../secret.txt");
        assert_eq!(json["message"], error.to_string());
    }

    #[test]
    fn maps_io_error_kinds_to_codes() {
        let missing = io::Error::from(io::ErrorKind::NotFound);
        let denied = io::Error::from(io::ErrorKind::PermissionDenied);
        let other = io::Error::from(io::ErrorKind::InvalidData);

        assert_eq!(
            AppError::from_io(&missing, "a"),
            AppError::workspace(WorkspaceCode::NotFound, "a")
        );
        assert_eq!(
            AppError::from_io(&denied, "a"),
            AppError::workspace(WorkspaceCode::PermissionDenied, "a")
        );
        assert_eq!(
            AppError::from_io(&other, "a"),
            AppError::workspace(WorkspaceCode::ReadWriteFailed, "a")
        );
    }
}
