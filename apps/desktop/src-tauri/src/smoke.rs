use std::env;
use std::fs;
use std::path::{Path, PathBuf};

use serde_json::{json, Value};
use tauri::{AppHandle, Manager};

use crate::error::AppResult;
use crate::pipeline::build_design_tree;
use crate::render::ExtractionOptions;
use crate::workspace::paths::canonical_folder;
use crate::workspace::ActiveWorkspace;

const WORKSPACE_VARIABLE: &str = "M2F_SMOKE_WORKSPACE";
const OUTPUT_VARIABLE: &str = "M2F_SMOKE_OUTPUT";
const WIDTHS_VARIABLE: &str = "M2F_SMOKE_WIDTHS";
const SMART_LAYOUT_VARIABLE: &str = "M2F_SMOKE_SMART_LAYOUT";
const DEFAULT_WIDTH: u32 = 1440;

pub fn run_if_requested(app: &AppHandle) {
    let (Some(workspace), Some(output)) = (
        env::var_os(WORKSPACE_VARIABLE),
        env::var_os(OUTPUT_VARIABLE),
    ) else {
        return;
    };

    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        let outcome = convert_workspace(&app, Path::new(&workspace)).await;
        let exit_code = i32::from(outcome.is_err());
        let report = outcome.unwrap_or_else(|error| json!({ "error": error }));

        let written = fs::write(PathBuf::from(output), format!("{report:#}\n"));
        app.exit(if written.is_ok() { exit_code } else { 1 });
    });
}

async fn convert_workspace(app: &AppHandle, workspace: &Path) -> AppResult<Value> {
    let workspace_root = canonical_folder(workspace)?;
    app.state::<ActiveWorkspace>().open(workspace_root.clone());

    let options = ExtractionOptions {
        smart_layout: env::var_os(SMART_LAYOUT_VARIABLE).is_some(),
    };
    build_design_tree(app, workspace_root, &requested_widths(), options).await
}

fn requested_widths() -> Vec<u32> {
    let widths: Vec<u32> = env::var(WIDTHS_VARIABLE)
        .unwrap_or_default()
        .split(',')
        .filter_map(|width| width.trim().parse().ok())
        .collect();

    if widths.is_empty() {
        vec![DEFAULT_WIDTH]
    } else {
        widths
    }
}
