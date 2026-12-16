use std::path::{Path, PathBuf};

use serde::Serialize;

const NODE: &str = "node";
const NPX: &str = "npx";
const PUBLISHED_PACKAGE: &str = "markup2frame-mcp";
const SERVER_SCRIPT_IN_REPOSITORY: &str = "../../../packages/mcp-server/src/index.ts";

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct McpLaunch {
    pub command: String,
    pub args: Vec<String>,
    pub app_path: String,
    pub runs_from_source: bool,
}

pub fn mcp_launch(app_path: &Path, server_script: Option<&Path>) -> McpLaunch {
    let app_path = app_path.display().to_string();

    match server_script {
        Some(script) => McpLaunch {
            command: NODE.to_string(),
            args: vec![script.display().to_string()],
            app_path,
            runs_from_source: true,
        },
        None => McpLaunch {
            command: NPX.to_string(),
            args: vec![PUBLISHED_PACKAGE.to_string()],
            app_path,
            runs_from_source: false,
        },
    }
}

pub fn server_script_in_repository() -> Option<PathBuf> {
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
    fn runs_the_server_from_the_repository_with_node() {
        let launch = mcp_launch(
            Path::new("apps/markup2frame"),
            Some(Path::new("packages/mcp-server/src/index.ts")),
        );

        assert_eq!(
            launch,
            McpLaunch {
                command: "node".to_string(),
                args: vec!["packages/mcp-server/src/index.ts".to_string()],
                app_path: "apps/markup2frame".to_string(),
                runs_from_source: true,
            }
        );
    }

    #[test]
    fn runs_the_published_package_when_there_is_no_repository() {
        let launch = mcp_launch(Path::new("apps/markup2frame"), None);

        assert_eq!(launch.command, "npx");
        assert_eq!(launch.args, ["markup2frame-mcp"]);
        assert!(!launch.runs_from_source);
    }

    #[test]
    fn finds_the_server_script_of_this_repository() {
        let script = server_script_in_repository().expect("the script exists in the repository");

        assert!(script.ends_with(Path::new("mcp-server").join("src").join("index.ts")));
    }
}
