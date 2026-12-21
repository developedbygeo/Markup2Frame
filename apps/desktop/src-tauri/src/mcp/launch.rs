use std::path::{Path, PathBuf};

use serde::Serialize;

const NODE: &str = "node";
const SERVER_SCRIPT_IN_REPOSITORY: &str = "../../../packages/mcp-server/src/index.ts";
const SHIPPED_SERVER_SCRIPT: &str = "mcp/markup2frame-mcp.mjs";

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct McpLaunch {
    pub command: String,
    pub args: Vec<String>,
    pub app_path: String,
}

pub fn mcp_launch(app_path: &Path, server_script: &Path) -> McpLaunch {
    McpLaunch {
        command: NODE.to_string(),
        args: vec![server_script.display().to_string()],
        app_path: app_path.display().to_string(),
    }
}

pub fn server_script(resource_folder: &Path) -> PathBuf {
    server_script_in_repository().unwrap_or_else(|| shipped_server_script(resource_folder))
}

fn shipped_server_script(resource_folder: &Path) -> PathBuf {
    dunce::simplified(&resource_folder.join(SHIPPED_SERVER_SCRIPT)).to_path_buf()
}

fn server_script_in_repository() -> Option<PathBuf> {
    if !cfg!(debug_assertions) {
        return None;
    }
    let script = Path::new(env!("CARGO_MANIFEST_DIR")).join(SERVER_SCRIPT_IN_REPOSITORY);
    dunce::canonicalize(script).ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn runs_the_server_script_with_node() {
        let launch = mcp_launch(
            Path::new("apps/markup2frame"),
            Path::new("resources/mcp/markup2frame-mcp.mjs"),
        );

        assert_eq!(
            launch,
            McpLaunch {
                command: "node".to_string(),
                args: vec!["resources/mcp/markup2frame-mcp.mjs".to_string()],
                app_path: "apps/markup2frame".to_string(),
            }
        );
    }

    #[test]
    fn finds_the_shipped_server_script_in_the_resources_of_the_app() {
        let script = shipped_server_script(Path::new("resources"));

        assert_eq!(
            script,
            Path::new("resources")
                .join("mcp")
                .join("markup2frame-mcp.mjs")
        );
    }

    #[test]
    fn prefers_the_server_script_of_this_repository_in_a_development_build() {
        let script = server_script(Path::new("resources"));

        assert!(script.ends_with(Path::new("mcp-server").join("src").join("index.ts")));
    }
}
