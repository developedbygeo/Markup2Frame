use std::fs;
use std::path::Path;

use crate::error::{AppError, AppResult};

pub const MANIFEST_FILE: &str = "manifest.json";
const PLUGIN_FILES: &[&str] = &[MANIFEST_FILE, "dist/code.js", "dist/ui.html"];

pub fn install_plugin(shipped_folder: &Path, plugin_folder: &Path) -> AppResult<()> {
    for file in PLUGIN_FILES {
        let installed = plugin_folder.join(file);
        let described = installed.display().to_string();
        let failed = |error: std::io::Error| AppError::from_io(&error, &described);

        if let Some(parent) = installed.parent() {
            fs::create_dir_all(parent).map_err(failed)?;
        }
        fs::copy(shipped_folder.join(file), &installed).map_err(failed)?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::error::WorkspaceCode;
    use tempfile::TempDir;

    fn shipped_plugin() -> TempDir {
        let shipped = tempfile::tempdir().expect("temp dir");
        fs::create_dir_all(shipped.path().join("dist")).expect("folder");
        fs::write(shipped.path().join("manifest.json"), "{\"name\":\"new\"}").expect("manifest");
        fs::write(shipped.path().join("dist/code.js"), "new code").expect("code");
        fs::write(shipped.path().join("dist/ui.html"), "new ui").expect("ui");
        shipped
    }

    fn text_of(folder: &Path, file: &str) -> String {
        fs::read_to_string(folder.join(file)).expect("readable file")
    }

    #[test]
    fn copies_the_manifest_and_the_built_files_into_a_new_folder() {
        let shipped = shipped_plugin();
        let home = tempfile::tempdir().expect("temp dir");
        let plugin_folder = home.path().join("Markup2Frame").join("Figma plugin");

        install_plugin(shipped.path(), &plugin_folder).expect("installed");

        assert_eq!(
            text_of(&plugin_folder, "manifest.json"),
            "{\"name\":\"new\"}"
        );
        assert_eq!(text_of(&plugin_folder, "dist/code.js"), "new code");
        assert_eq!(text_of(&plugin_folder, "dist/ui.html"), "new ui");
    }

    #[test]
    fn replaces_the_files_of_an_older_version() {
        let shipped = shipped_plugin();
        let plugin_folder = tempfile::tempdir().expect("temp dir");
        fs::create_dir_all(plugin_folder.path().join("dist")).expect("folder");
        fs::write(plugin_folder.path().join("dist/code.js"), "old code").expect("old code");

        install_plugin(shipped.path(), plugin_folder.path()).expect("installed");

        assert_eq!(text_of(plugin_folder.path(), "dist/code.js"), "new code");
    }

    #[test]
    fn reports_a_plugin_that_was_not_shipped_with_the_app() {
        let nothing_shipped = tempfile::tempdir().expect("temp dir");
        let plugin_folder = tempfile::tempdir().expect("temp dir");

        let result = install_plugin(nothing_shipped.path(), plugin_folder.path());

        assert!(matches!(
            result,
            Err(AppError::Workspace {
                code: WorkspaceCode::NotFound,
                ..
            })
        ));
    }
}
