use std::fs;
use std::path::Path;

use serde_json::{json, Map, Value};

use super::launch::McpLaunch;
use crate::error::{AppError, AppResult, WorkspaceCode};
use crate::workspace::paths::resolve_for_write;

pub const CONFIG_FILE_NAME: &str = ".mcp.json";
pub const APP_PATH_VARIABLE: &str = "MARKUP2FRAME_APP";

const SERVERS_FIELD: &str = "mcpServers";
const SERVER_NAME: &str = "markup2frame";

pub fn add_server_to_workspace(root: &Path, launch: &McpLaunch) -> AppResult<()> {
    let file = resolve_for_write(root, CONFIG_FILE_NAME)?;
    let existing = if file.is_file() {
        let contents = fs::read_to_string(&file)
            .map_err(|error| AppError::from_io(&error, CONFIG_FILE_NAME))?;
        Some(contents)
    } else {
        None
    };

    let updated = config_with_server(existing.as_deref(), launch)?;
    fs::write(&file, updated).map_err(|error| AppError::from_io(&error, CONFIG_FILE_NAME))
}

pub fn config_with_server(existing: Option<&str>, launch: &McpLaunch) -> AppResult<String> {
    let unreadable = || AppError::workspace(WorkspaceCode::McpConfigUnreadable, CONFIG_FILE_NAME);

    let mut config = match existing.map(str::trim) {
        None | Some("") => Map::new(),
        Some(contents) => match serde_json::from_str(contents) {
            Ok(Value::Object(config)) => config,
            _ => return Err(unreadable()),
        },
    };
    let servers = config
        .entry(SERVERS_FIELD)
        .or_insert_with(|| Value::Object(Map::new()))
        .as_object_mut()
        .ok_or_else(unreadable)?;
    servers.insert(SERVER_NAME.to_string(), server_entry(launch));

    let mut text = serde_json::to_string_pretty(&config).map_err(|_| unreadable())?;
    text.push('\n');
    Ok(text)
}

fn server_entry(launch: &McpLaunch) -> Value {
    json!({
        "command": launch.command,
        "args": launch.args,
        "env": { APP_PATH_VARIABLE: launch.app_path },
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::workspace::paths::canonical_folder;

    fn launch() -> McpLaunch {
        McpLaunch {
            command: "node".to_string(),
            args: vec!["server/index.ts".to_string()],
            app_path: "apps/markup2frame".to_string(),
            runs_from_source: true,
        }
    }

    fn parsed(config: &str) -> Value {
        serde_json::from_str(config).expect("valid json")
    }

    #[test]
    fn writes_a_new_config_with_the_server() {
        let config = config_with_server(None, &launch()).expect("config");

        assert_eq!(
            parsed(&config),
            json!({
                "mcpServers": {
                    "markup2frame": {
                        "command": "node",
                        "args": ["server/index.ts"],
                        "env": { "MARKUP2FRAME_APP": "apps/markup2frame" },
                    },
                },
            })
        );
        assert!(config.ends_with("}\n"));
    }

    #[test]
    fn keeps_the_other_servers_and_settings_of_an_existing_config() {
        let existing =
            r#"{ "note": "mine", "mcpServers": { "figma": { "command": "figma-mcp" } } }"#;

        let config = parsed(&config_with_server(Some(existing), &launch()).expect("config"));

        assert_eq!(config["note"], "mine");
        assert_eq!(config["mcpServers"]["figma"]["command"], "figma-mcp");
        assert_eq!(config["mcpServers"]["markup2frame"]["command"], "node");
    }

    #[test]
    fn replaces_an_older_entry_for_this_server() {
        let existing = r#"{ "mcpServers": { "markup2frame": { "command": "old" } } }"#;

        let config = parsed(&config_with_server(Some(existing), &launch()).expect("config"));

        assert_eq!(config["mcpServers"]["markup2frame"]["command"], "node");
    }

    #[test]
    fn treats_an_empty_file_as_a_new_config() {
        let config = config_with_server(Some("  \n"), &launch()).expect("config");

        assert_eq!(
            parsed(&config)["mcpServers"]["markup2frame"]["command"],
            "node"
        );
    }

    #[test]
    fn refuses_to_overwrite_a_config_it_cannot_read() {
        for existing in ["{ not json", "[]", r#"{ "mcpServers": "none" }"#] {
            assert_eq!(
                config_with_server(Some(existing), &launch()),
                Err(AppError::workspace(
                    WorkspaceCode::McpConfigUnreadable,
                    CONFIG_FILE_NAME
                )),
                "{existing}"
            );
        }
    }

    #[test]
    fn adds_the_server_to_the_config_file_of_a_workspace() {
        let folder = tempfile::tempdir().expect("temp dir");
        let root = canonical_folder(folder.path()).expect("canonical root");
        fs::write(
            root.join(CONFIG_FILE_NAME),
            r#"{ "mcpServers": { "figma": { "command": "figma-mcp" } } }"#,
        )
        .expect("existing config");

        add_server_to_workspace(&root, &launch()).expect("added");

        let config = parsed(&fs::read_to_string(root.join(CONFIG_FILE_NAME)).expect("config"));
        assert_eq!(config["mcpServers"]["figma"]["command"], "figma-mcp");
        assert_eq!(
            config["mcpServers"]["markup2frame"]["env"]["MARKUP2FRAME_APP"],
            "apps/markup2frame"
        );
    }

    #[test]
    fn leaves_an_unreadable_config_file_untouched() {
        let folder = tempfile::tempdir().expect("temp dir");
        let root = canonical_folder(folder.path()).expect("canonical root");
        fs::write(root.join(CONFIG_FILE_NAME), "{ not json").expect("existing config");

        let result = add_server_to_workspace(&root, &launch());

        assert!(result.is_err());
        assert_eq!(
            fs::read_to_string(root.join(CONFIG_FILE_NAME)).ok(),
            Some("{ not json".to_string())
        );
    }
}
