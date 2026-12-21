use std::future::Future;
use std::path::PathBuf;
use std::pin::Pin;

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::error::AppResult;

pub type Pending<Output> = Pin<Box<dyn Future<Output = AppResult<Output>> + Send>>;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceSummary {
    pub id: String,
    pub name: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewWorkspace {
    pub name: String,
    pub html: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExtractRequest {
    pub workspace_id: String,
    pub widths: Vec<u32>,
    #[serde(default)]
    pub smart_layout: bool,
}

pub trait Automation: Send + Sync {
    fn workspaces(&self) -> Vec<WorkspaceSummary>;

    fn workspace_root(&self, workspace_id: &str) -> Option<PathBuf>;

    fn create_workspace(&self, workspace: NewWorkspace) -> AppResult<WorkspaceSummary>;

    fn extract(&self, request: ExtractRequest) -> Pending<Value>;
}
