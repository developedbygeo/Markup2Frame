use std::path::PathBuf;

use serde_json::Value;
use tauri::{AppHandle, Manager};

use super::automation::{Automation, ExtractRequest, Pending, WorkspaceSummary};
use crate::error::{AppError, WorkspaceCode};
use crate::pipeline::build_design_tree;
use crate::render::ExtractionOptions;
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
