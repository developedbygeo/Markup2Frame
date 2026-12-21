use std::path::{Path, PathBuf};

use serde_json::Value;
use tauri::{AppHandle, Manager};

use super::automation::{Automation, ExtractRequest, NewWorkspace, Pending, WorkspaceSummary};
use crate::error::{AppError, AppResult, WorkspaceCode};
use crate::pipeline::build_design_tree;
use crate::render::ExtractionOptions;
use crate::workspace::commands::create_workspace_for_automation;
use crate::workspace::{workspace_id, ActiveWorkspace};

pub struct AppAutomation {
    app: AppHandle,
}

impl AppAutomation {
    pub fn new(app: &AppHandle) -> Self {
        Self { app: app.clone() }
    }
}

impl Automation for AppAutomation {
    fn workspaces(&self) -> Vec<WorkspaceSummary> {
        let Ok(root) = self.app.state::<ActiveWorkspace>().root() else {
            return Vec::new();
        };
        let name = root
            .file_name()
            .map(|name| name.to_string_lossy().into_owned())
            .unwrap_or_default();

        vec![WorkspaceSummary {
            id: workspace_id(&root),
            name,
        }]
    }

    fn create_workspace(&self, workspace: NewWorkspace) -> AppResult<WorkspaceSummary> {
        let created = create_workspace_for_automation(&self.app, &workspace.name, &workspace.html)
            .map_err(|error| naming_only_the_workspace(error, &workspace.name))?;

        Ok(WorkspaceSummary {
            id: workspace_id(Path::new(&created.path)),
            name: created.name,
        })
    }

    fn workspace_root(&self, requested_id: &str) -> Option<PathBuf> {
        let root = self.app.state::<ActiveWorkspace>().root().ok()?;
        (workspace_id(&root) == requested_id).then_some(root)
    }

    fn extract(&self, request: ExtractRequest) -> Pending<Value> {
        let app = self.app.clone();

        Box::pin(async move {
            let unknown_workspace =
                || AppError::workspace(WorkspaceCode::UnknownId, &request.workspace_id);
            let root = app
                .state::<ActiveWorkspace>()
                .root()
                .map_err(|_| unknown_workspace())?;
            if workspace_id(&root) != request.workspace_id {
                return Err(unknown_workspace());
            }

            let options = ExtractionOptions {
                smart_layout: request.smart_layout,
            };
            build_design_tree(&app, root, &request.widths, options).await
        })
    }
}

fn naming_only_the_workspace(error: AppError, name: &str) -> AppError {
    match error {
        AppError::Workspace { code, .. } => AppError::workspace(code, name),
        other => other,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::error::RenderCode;

    #[test]
    fn replaces_the_folder_path_in_a_workspace_error_with_the_name() {
        let with_a_path = AppError::workspace(
            WorkspaceCode::AlreadyExists,
            "C:/Users/me/Markup2Frame/Landing",
        );

        assert_eq!(
            naming_only_the_workspace(with_a_path, "Landing"),
            AppError::workspace(WorkspaceCode::AlreadyExists, "Landing")
        );
    }

    #[test]
    fn leaves_other_errors_as_they_are() {
        let render_error = AppError::render(RenderCode::InvalidViewport, 0);

        assert_eq!(
            naming_only_the_workspace(render_error.clone(), "Landing"),
            render_error
        );
    }
}
