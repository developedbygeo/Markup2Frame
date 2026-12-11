mod asset;
mod bridge;
mod extract;
mod local_models;
mod pty;
mod render;
mod workspace;

use std::io;

use serde::ser::SerializeMap;
use serde::{Serialize, Serializer};

pub use asset::AssetCode;
pub use bridge::BridgeCode;
pub use extract::ExtractCode;
pub use local_models::LocalModelsCode;
pub use pty::PtyCode;
pub use render::RenderCode;
pub use workspace::WorkspaceCode;

use asset::asset_message;
use bridge::bridge_message;
use extract::extract_message;
use local_models::local_models_message;
use pty::pty_message;
use render::render_message;
use workspace::workspace_message;

#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
pub enum AppError {
    #[error("{}", workspace_message(*.code, .path))]
    Workspace { code: WorkspaceCode, path: String },

    #[error("{}", render_message(*.code, *.viewport_width, .detail.as_deref()))]
    Render {
        code: RenderCode,
        viewport_width: u32,
        detail: Option<String>,
    },

    #[error("{}", asset_message(*.code, .path))]
    Asset { code: AssetCode, path: String },

    #[error("{}", extract_message(*.code, .problems))]
    Extract {
        code: ExtractCode,
        problems: Vec<String>,
    },

    #[error("{}", bridge_message(*.code))]
    Bridge { code: BridgeCode },

    #[error("{}", local_models_message(*.code, .endpoint))]
    LocalModels {
        code: LocalModelsCode,
        endpoint: String,
    },

    #[error("{}", pty_message(*.code, .detail.as_deref()))]
    Pty {
        code: PtyCode,
        detail: Option<String>,
    },
}

pub type AppResult<T> = Result<T, AppError>;

impl AppError {
    pub fn workspace(code: WorkspaceCode, path: impl Into<String>) -> Self {
        Self::Workspace {
            code,
            path: path.into(),
        }
    }

    pub fn asset(code: AssetCode, path: impl Into<String>) -> Self {
        Self::Asset {
            code,
            path: path.into(),
        }
    }

    pub fn bridge(code: BridgeCode) -> Self {
        Self::Bridge { code }
    }

    pub fn extract(code: ExtractCode, problems: Vec<String>) -> Self {
        Self::Extract { code, problems }
    }

    pub fn local_models(code: LocalModelsCode, endpoint: impl Into<String>) -> Self {
        Self::LocalModels {
            code,
            endpoint: endpoint.into(),
        }
    }

    pub fn pty(code: PtyCode) -> Self {
        Self::Pty { code, detail: None }
    }

    pub fn pty_with_detail(code: PtyCode, detail: impl Into<String>) -> Self {
        Self::Pty {
            code,
            detail: Some(detail.into()),
        }
    }

    pub fn render(code: RenderCode, viewport_width: u32) -> Self {
        Self::Render {
            code,
            viewport_width,
            detail: None,
        }
    }

    pub fn render_with_detail(
        code: RenderCode,
        viewport_width: u32,
        detail: impl Into<String>,
    ) -> Self {
        Self::Render {
            code,
            viewport_width,
            detail: Some(detail.into()),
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
        let mut fields = serializer.serialize_map(None)?;
        fields.serialize_entry("message", &self.to_string())?;

        match self {
            Self::Workspace { code, path } => {
                fields.serialize_entry("kind", "workspace")?;
                fields.serialize_entry("code", code)?;
                fields.serialize_entry("path", path)?;
            }
            Self::Render {
                code,
                viewport_width,
                detail,
            } => {
                fields.serialize_entry("kind", "render")?;
                fields.serialize_entry("code", code)?;
                fields.serialize_entry("viewportWidth", viewport_width)?;
                fields.serialize_entry("detail", detail)?;
            }
            Self::Asset { code, path } => {
                fields.serialize_entry("kind", "asset")?;
                fields.serialize_entry("code", code)?;
                fields.serialize_entry("path", path)?;
            }
            Self::Extract { code, problems } => {
                fields.serialize_entry("kind", "extract")?;
                fields.serialize_entry("code", code)?;
                fields.serialize_entry("problems", problems)?;
            }
            Self::Bridge { code } => {
                fields.serialize_entry("kind", "bridge")?;
                fields.serialize_entry("code", code)?;
            }
            Self::LocalModels { code, endpoint } => {
                fields.serialize_entry("kind", "localModels")?;
                fields.serialize_entry("code", code)?;
                fields.serialize_entry("endpoint", endpoint)?;
            }
            Self::Pty { code, detail } => {
                fields.serialize_entry("kind", "pty")?;
                fields.serialize_entry("code", code)?;
                fields.serialize_entry("detail", detail)?;
            }
        }
        fields.end()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn serializes_a_workspace_error_with_kind_code_message_and_path() {
        let error = AppError::workspace(WorkspaceCode::OutsideRoot, "../secret.txt");

        let json = serde_json::to_value(&error).expect("serializable");

        assert_eq!(json["kind"], "workspace");
        assert_eq!(json["code"], "outsideRoot");
        assert_eq!(json["path"], "../secret.txt");
        assert_eq!(json["message"], error.to_string());
    }

    #[test]
    fn serializes_a_render_error_with_its_viewport_and_detail() {
        let error = AppError::render_with_detail(RenderCode::ScriptFailed, 1440, "boom");

        let json = serde_json::to_value(&error).expect("serializable");

        assert_eq!(json["kind"], "render");
        assert_eq!(json["code"], "scriptFailed");
        assert_eq!(json["viewportWidth"], 1440);
        assert_eq!(json["detail"], "boom");
        assert!(error.to_string().contains("(boom)"));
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
