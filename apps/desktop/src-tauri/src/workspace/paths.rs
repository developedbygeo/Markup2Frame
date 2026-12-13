use std::fs;
use std::path::{Component, Path, PathBuf};

use crate::error::{AppError, AppResult, WorkspaceCode};

pub fn canonical_folder(path: &Path) -> AppResult<PathBuf> {
    let display_path = path.display().to_string();
    let canonical =
        dunce::canonicalize(path).map_err(|error| AppError::from_io(&error, &display_path))?;

    if canonical.is_dir() {
        Ok(canonical)
    } else {
        Err(AppError::workspace(
            WorkspaceCode::NotADirectory,
            display_path,
        ))
    }
}

pub fn absolute_folder(folder: &str) -> AppResult<PathBuf> {
    let path = PathBuf::from(folder.trim());

    if path.is_absolute() {
        Ok(path)
    } else {
        Err(AppError::workspace(
            WorkspaceCode::FolderNotAbsolute,
            folder,
        ))
    }
}

pub fn resolve_existing(root: &Path, relative: &str) -> AppResult<PathBuf> {
    let candidate = root.join(checked_relative_path(relative)?);
    let canonical =
        dunce::canonicalize(&candidate).map_err(|error| AppError::from_io(&error, relative))?;

    ensure_inside(root, &canonical, relative)?;
    Ok(canonical)
}

pub fn resolve_for_write(root: &Path, relative: &str) -> AppResult<PathBuf> {
    let candidate = root.join(checked_relative_path(relative)?);
    let parent = candidate
        .parent()
        .ok_or_else(|| AppError::workspace(WorkspaceCode::OutsideRoot, relative))?;

    fs::create_dir_all(parent).map_err(|error| AppError::from_io(&error, relative))?;
    let canonical_parent =
        dunce::canonicalize(parent).map_err(|error| AppError::from_io(&error, relative))?;
    ensure_inside(root, &canonical_parent, relative)?;

    if candidate.exists() {
        return resolve_existing(root, relative);
    }
    Ok(candidate)
}

fn checked_relative_path(relative: &str) -> AppResult<PathBuf> {
    let path = Path::new(relative);
    let stays_below_root = path
        .components()
        .all(|component| matches!(component, Component::Normal(_) | Component::CurDir));
    let names_a_file = path
        .components()
        .any(|component| matches!(component, Component::Normal(_)));

    if stays_below_root && names_a_file {
        Ok(path.to_path_buf())
    } else {
        Err(AppError::workspace(WorkspaceCode::OutsideRoot, relative))
    }
}

fn ensure_inside(root: &Path, canonical: &Path, relative: &str) -> AppResult<()> {
    if canonical.starts_with(root) {
        Ok(())
    } else {
        Err(AppError::workspace(WorkspaceCode::OutsideRoot, relative))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;

    struct Workspace {
        _parent: TempDir,
        root: PathBuf,
        outside_file: PathBuf,
    }

    fn workspace() -> Workspace {
        let parent = tempfile::tempdir().expect("temp dir");
        let root = parent.path().join("workspace");
        fs::create_dir_all(root.join("assets")).expect("workspace folders");
        fs::write(root.join("index.html"), "<p>page</p>").expect("index file");
        fs::write(root.join("assets/logo.svg"), "<svg/>").expect("asset file");

        let outside_file = parent.path().join("secret.txt");
        fs::write(&outside_file, "secret").expect("outside file");

        Workspace {
            root: canonical_folder(&root).expect("canonical root"),
            outside_file,
            _parent: parent,
        }
    }

    fn outside_root(relative: &str) -> AppError {
        AppError::workspace(WorkspaceCode::OutsideRoot, relative)
    }

    #[test]
    fn resolves_a_file_in_a_subfolder() {
        let workspace = workspace();

        let resolved = resolve_existing(&workspace.root, "assets/logo.svg");

        assert_eq!(resolved, Ok(workspace.root.join("assets").join("logo.svg")));
    }

    #[test]
    fn rejects_parent_directory_segments() {
        let workspace = workspace();

        for relative in ["../secret.txt", "assets/../../secret.txt", ".."] {
            assert_eq!(
                resolve_existing(&workspace.root, relative),
                Err(outside_root(relative)),
                "{relative:?} should be rejected"
            );
        }
    }

    #[test]
    fn rejects_absolute_paths() {
        let workspace = workspace();
        let absolute = workspace.outside_file.display().to_string();

        assert_eq!(
            resolve_existing(&workspace.root, &absolute),
            Err(outside_root(&absolute))
        );
        assert_eq!(
            resolve_existing(&workspace.root, "/etc/passwd"),
            Err(outside_root("/etc/passwd"))
        );
    }

    #[test]
    fn rejects_a_path_that_names_no_file() {
        let workspace = workspace();

        for relative in ["", ".", "./"] {
            assert_eq!(
                resolve_existing(&workspace.root, relative),
                Err(outside_root(relative))
            );
        }
    }

    #[test]
    fn reports_a_missing_file() {
        let workspace = workspace();

        assert_eq!(
            resolve_existing(&workspace.root, "missing.html"),
            Err(AppError::workspace(WorkspaceCode::NotFound, "missing.html"))
        );
    }

    #[cfg(unix)]
    #[test]
    fn rejects_a_symlink_that_points_outside_the_workspace() {
        let workspace = workspace();
        std::os::unix::fs::symlink(&workspace.outside_file, workspace.root.join("link.txt"))
            .expect("symlink");

        assert_eq!(
            resolve_existing(&workspace.root, "link.txt"),
            Err(outside_root("link.txt"))
        );
        assert_eq!(
            resolve_for_write(&workspace.root, "link.txt"),
            Err(outside_root("link.txt"))
        );
    }

    #[test]
    fn resolves_a_new_file_and_creates_its_folders() {
        let workspace = workspace();

        let resolved = resolve_for_write(&workspace.root, "pages/about/index.html");

        assert_eq!(resolved, Ok(workspace.root.join("pages/about/index.html")));
        assert!(workspace.root.join("pages/about").is_dir());
    }

    #[test]
    fn rejects_writing_outside_the_workspace() {
        let workspace = workspace();

        assert_eq!(
            resolve_for_write(&workspace.root, "../created.txt"),
            Err(outside_root("../created.txt"))
        );
    }

    #[test]
    fn accepts_a_full_folder_path_and_trims_it() {
        let workspace = workspace();
        let padded = format!("  {}  ", workspace.root.display());

        assert_eq!(absolute_folder(&padded), Ok(workspace.root.clone()));
    }

    #[test]
    fn rejects_a_folder_that_is_not_a_full_path() {
        for folder in ["", "designs", "../designs", "./here"] {
            assert_eq!(
                absolute_folder(folder),
                Err(AppError::workspace(
                    WorkspaceCode::FolderNotAbsolute,
                    folder
                )),
                "{folder:?}"
            );
        }
    }

    #[test]
    fn refuses_to_open_a_file_as_a_folder() {
        let workspace = workspace();
        let file = workspace.root.join("index.html");

        assert_eq!(
            canonical_folder(&file),
            Err(AppError::workspace(
                WorkspaceCode::NotADirectory,
                file.display().to_string()
            ))
        );
    }
}
