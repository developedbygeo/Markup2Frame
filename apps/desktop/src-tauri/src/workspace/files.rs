use std::fs;
use std::path::Path;

use serde::Serialize;

use super::name::validate_workspace_name;
use super::paths::{canonical_folder, resolve_existing, resolve_for_write};
use super::template::{AGENT_GUIDES, INDEX_FILE_NAME, STARTER_PAGE};
use crate::error::{AppError, AppResult, WorkspaceCode};

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceInfo {
    pub name: String,
    pub path: String,
}

pub fn create_workspace(
    workspaces_folder: &Path,
    name: &str,
    html: Option<&str>,
) -> AppResult<WorkspaceInfo> {
    let folder = workspaces_folder.join(validate_workspace_name(name)?);
    let display_path = folder.display().to_string();
    if folder.exists() {
        return Err(AppError::workspace(
            WorkspaceCode::AlreadyExists,
            display_path,
        ));
    }

    let write = |file_name: &str, contents: &str| {
        fs::write(folder.join(file_name), contents)
            .map_err(|error| AppError::from_io(&error, &display_path))
    };
    fs::create_dir_all(&folder).map_err(|error| AppError::from_io(&error, &display_path))?;
    write(INDEX_FILE_NAME, html.unwrap_or(STARTER_PAGE))?;
    for (file_name, contents) in AGENT_GUIDES {
        write(file_name, contents)?;
    }

    open_workspace(&folder)
}

pub fn open_workspace(folder: &Path) -> AppResult<WorkspaceInfo> {
    let root = canonical_folder(folder)?;
    let name = root
        .file_name()
        .map(|name| name.to_string_lossy().into_owned())
        .unwrap_or_default();

    Ok(WorkspaceInfo {
        name,
        path: root.display().to_string(),
    })
}

pub fn read_workspace_file(root: &Path, relative: &str) -> AppResult<String> {
    let path = resolve_existing(root, relative)?;
    fs::read_to_string(path).map_err(|error| AppError::from_io(&error, relative))
}

pub fn write_workspace_file(root: &Path, relative: &str, contents: &str) -> AppResult<()> {
    let path = resolve_for_write(root, relative)?;
    fs::write(path, contents).map_err(|error| AppError::from_io(&error, relative))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;
    use tempfile::TempDir;

    fn workspaces_folder() -> TempDir {
        tempfile::tempdir().expect("temp dir")
    }

    fn root_of(workspace: &WorkspaceInfo) -> PathBuf {
        PathBuf::from(&workspace.path)
    }

    fn new_workspace_root(folder: &TempDir) -> PathBuf {
        root_of(&create_workspace(folder.path(), "Landing", None).expect("created"))
    }

    #[test]
    fn creates_a_workspace_with_the_starter_page_and_agent_guides() {
        let folder = workspaces_folder();

        let workspace = create_workspace(folder.path(), "Landing", None).expect("created");
        let root = root_of(&workspace);

        assert_eq!(workspace.name, "Landing");
        assert_eq!(
            read_workspace_file(&root, "index.html").as_deref(),
            Ok(STARTER_PAGE)
        );
        assert_eq!(
            read_workspace_file(&root, "CLAUDE.md").as_deref(),
            Ok("@AGENTS.md\n")
        );
        assert!(root.join("AGENTS.md").is_file());
    }

    #[test]
    fn uses_pasted_html_as_the_page() {
        let folder = workspaces_folder();

        let workspace =
            create_workspace(folder.path(), "Pasted", Some("<p>pasted</p>")).expect("created");

        assert_eq!(
            read_workspace_file(&root_of(&workspace), "index.html").as_deref(),
            Ok("<p>pasted</p>")
        );
    }

    #[test]
    fn refuses_to_overwrite_an_existing_folder() {
        let folder = workspaces_folder();
        create_workspace(folder.path(), "Landing", None).expect("created");

        let second = create_workspace(folder.path(), "Landing", None);

        assert!(matches!(
            second,
            Err(AppError::Workspace {
                code: WorkspaceCode::AlreadyExists,
                ..
            })
        ));
    }

    #[test]
    fn rejects_a_name_that_would_leave_the_workspaces_folder() {
        let folder = workspaces_folder();

        let result = create_workspace(folder.path(), "../escape", None);

        assert_eq!(
            result,
            Err(AppError::workspace(WorkspaceCode::InvalidName, "../escape"))
        );
    }

    #[test]
    fn opens_an_existing_folder() {
        let folder = workspaces_folder();
        let created = create_workspace(folder.path(), "Landing", None).expect("created");

        assert_eq!(open_workspace(&root_of(&created)), Ok(created));
    }

    #[test]
    fn reports_a_missing_folder() {
        let folder = workspaces_folder();

        let result = open_workspace(&folder.path().join("missing"));

        assert!(matches!(
            result,
            Err(AppError::Workspace {
                code: WorkspaceCode::NotFound,
                ..
            })
        ));
    }

    #[test]
    fn writes_and_reads_back_a_file() {
        let folder = workspaces_folder();
        let root = new_workspace_root(&folder);

        write_workspace_file(&root, "styles/site.css", "body {}").expect("written");

        assert_eq!(
            read_workspace_file(&root, "styles/site.css").as_deref(),
            Ok("body {}")
        );
    }

    #[test]
    fn refuses_to_read_or_write_outside_the_workspace() {
        let folder = workspaces_folder();
        let root = new_workspace_root(&folder);
        let outside = AppError::workspace(WorkspaceCode::OutsideRoot, "../outside.txt");

        assert_eq!(
            read_workspace_file(&root, "../outside.txt"),
            Err(outside.clone())
        );
        assert_eq!(
            write_workspace_file(&root, "../outside.txt", "x"),
            Err(outside)
        );
        assert!(!folder.path().join("outside.txt").exists());
    }
}
