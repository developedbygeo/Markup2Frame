use std::env;
use std::fs;
use std::path::{Path, PathBuf};

use serde_json::{json, Value};
use tauri::{AppHandle, Manager};

use crate::error::AppResult;
use crate::render::{extract_page, Viewport};
use crate::workspace::paths::canonical_folder;
use crate::workspace::ActiveWorkspace;

const WORKSPACE_VARIABLE: &str = "M2F_SMOKE_WORKSPACE";
const OUTPUT_VARIABLE: &str = "M2F_SMOKE_OUTPUT";
const WIDTH: u32 = 1440;

pub fn run_if_requested(app: &AppHandle) {
    let (Some(workspace), Some(output)) = (
        env::var_os(WORKSPACE_VARIABLE),
        env::var_os(OUTPUT_VARIABLE),
    ) else {
        return;
    };

    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        let outcome = extract_workspace(&app, Path::new(&workspace)).await;
        let exit_code = i32::from(outcome.is_err());
        let report = outcome.unwrap_or_else(|error| json!({ "error": error }));

        let written = fs::write(PathBuf::from(output), format!("{report:#}\n"));
        app.exit(if written.is_ok() { exit_code } else { 1 });
    });
}

async fn extract_workspace(app: &AppHandle, workspace: &Path) -> AppResult<Value> {
    app.state::<ActiveWorkspace>()
        .open(canonical_folder(workspace)?);
    extract_page(app, Viewport::with_width(WIDTH)?).await
}
