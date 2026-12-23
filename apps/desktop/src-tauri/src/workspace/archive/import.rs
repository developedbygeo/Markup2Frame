use std::fs::{self, File};
use std::io::{self, Read};
use std::path::{Path, PathBuf};

use zip::ZipArchive;

use super::left_out::is_left_out;
use crate::error::{AppError, AppResult, WorkspaceCode};
use crate::workspace::files::{open_workspace, WorkspaceInfo};
use crate::workspace::name::validate_workspace_name;
use crate::workspace::template::INDEX_FILE_NAME;

const NAME_WITHOUT_A_USABLE_FILE_NAME: &str = "Imported workspace";
const MOST_FILES: usize = 20_000;
const LARGEST_UNPACKED_BYTES: u64 = 2 * 1024 * 1024 * 1024;

pub fn import_workspace(archive: &Path, workspaces_folder: &Path) -> AppResult<WorkspaceInfo> {
    let described = archive.display().to_string();
    let not_an_archive = || AppError::workspace(WorkspaceCode::NotAWorkspaceArchive, &described);

    let file = File::open(archive).map_err(|error| AppError::from_io(&error, &described))?;
    let mut opened = ZipArchive::new(file).map_err(|_| not_an_archive())?;
    if opened.by_name(INDEX_FILE_NAME).is_err() {
        return Err(not_an_archive());
    }
    if opened.len() > MOST_FILES {
        return Err(AppError::workspace(
            WorkspaceCode::ArchiveTooLarge,
            &described,
        ));
    }

    let folder = free_folder(workspaces_folder, &workspace_name_of(archive));
    let unpacked = unpack(&mut opened, &folder, &described);
    if unpacked.is_err() {
        let _ = fs::remove_dir_all(&folder);
    }
    unpacked?;
    open_workspace(&folder)
}

fn workspace_name_of(archive: &Path) -> String {
    let file_name = archive
        .file_stem()
        .map(|stem| stem.to_string_lossy().into_owned())
        .unwrap_or_default();

    validate_workspace_name(&file_name)
        .map(str::to_string)
        .unwrap_or_else(|_| NAME_WITHOUT_A_USABLE_FILE_NAME.to_string())
}

fn free_folder(workspaces_folder: &Path, name: &str) -> PathBuf {
    let first_choice = workspaces_folder.join(name);
    if !first_choice.exists() {
        return first_choice;
    }
    (2..)
        .map(|number| workspaces_folder.join(format!("{name} {number}")))
        .find(|candidate| !candidate.exists())
        .unwrap_or(first_choice)
}

fn unpack(opened: &mut ZipArchive<File>, folder: &Path, described: &str) -> AppResult<()> {
    let failed = |error: io::Error| AppError::from_io(&error, described);
    let not_an_archive = || AppError::workspace(WorkspaceCode::NotAWorkspaceArchive, described);
    let too_large = || AppError::workspace(WorkspaceCode::ArchiveTooLarge, described);
    let mut bytes_left = LARGEST_UNPACKED_BYTES;

    fs::create_dir_all(folder).map_err(failed)?;
    for index in 0..opened.len() {
        let entry = opened.by_index(index).map_err(|_| not_an_archive())?;
        let relative = entry.enclosed_name().ok_or_else(not_an_archive)?;
        if entry.is_symlink() || is_left_out(&relative) {
            continue;
        }

        let target = folder.join(&relative);
        if entry.is_dir() {
            fs::create_dir_all(&target).map_err(failed)?;
            continue;
        }
        if let Some(parent) = target.parent() {
            fs::create_dir_all(parent).map_err(failed)?;
        }
        let mut unpacked_file = File::create(&target).map_err(failed)?;
        let one_byte_over = bytes_left.saturating_add(1);
        let written =
            io::copy(&mut entry.take(one_byte_over), &mut unpacked_file).map_err(failed)?;
        bytes_left = bytes_left.checked_sub(written).ok_or_else(too_large)?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;
    use tempfile::TempDir;
    use zip::write::SimpleFileOptions;
    use zip::ZipWriter;

    fn archive_named(file_name: &str, entries: &[(&str, &str)]) -> (TempDir, PathBuf) {
        let downloads = tempfile::tempdir().expect("temp dir");
        let archive = downloads.path().join(file_name);
        let mut writer = ZipWriter::new(File::create(&archive).expect("archive"));
        for (name, contents) in entries {
            writer
                .start_file(*name, SimpleFileOptions::default())
                .expect("entry");
            writer.write_all(contents.as_bytes()).expect("contents");
        }
        writer.finish().expect("finished");
        (downloads, archive)
    }

    fn text_of(workspace: &WorkspaceInfo, relative: &str) -> String {
        fs::read_to_string(Path::new(&workspace.path).join(relative)).expect("readable file")
    }

    fn is_not_an_archive(result: &AppResult<WorkspaceInfo>) -> bool {
        matches!(
            result,
            Err(AppError::Workspace {
                code: WorkspaceCode::NotAWorkspaceArchive,
                ..
            })
        )
    }

    #[test]
    fn imports_a_workspace_named_after_the_archive() {
        let (_downloads, archive) = archive_named(
            "Landing.zip",
            &[
                ("index.html", "<h1>Page</h1>"),
                ("styles/site.css", "h1 {}"),
                (".m2f/snapshots/1/index.html", "<h1>Before</h1>"),
            ],
        );
        let workspaces = tempfile::tempdir().expect("temp dir");

        let workspace = import_workspace(&archive, workspaces.path()).expect("imported");

        assert_eq!(workspace.name, "Landing");
        assert_eq!(text_of(&workspace, "index.html"), "<h1>Page</h1>");
        assert_eq!(text_of(&workspace, "styles/site.css"), "h1 {}");
        assert_eq!(
            text_of(&workspace, ".m2f/snapshots/1/index.html"),
            "<h1>Before</h1>"
        );
    }

    #[test]
    fn numbers_the_name_instead_of_overwriting_an_existing_workspace() {
        let (_downloads, archive) = archive_named("Landing.zip", &[("index.html", "new")]);
        let workspaces = tempfile::tempdir().expect("temp dir");
        fs::create_dir_all(workspaces.path().join("Landing")).expect("existing");
        fs::write(workspaces.path().join("Landing/index.html"), "existing").expect("page");

        let second = import_workspace(&archive, workspaces.path()).expect("imported");
        let third = import_workspace(&archive, workspaces.path()).expect("imported");

        assert_eq!(second.name, "Landing 2");
        assert_eq!(third.name, "Landing 3");
        assert_eq!(
            fs::read_to_string(workspaces.path().join("Landing/index.html")).expect("page"),
            "existing"
        );
    }

    #[test]
    fn leaves_out_agent_configuration_and_version_control_from_another_computer() {
        let (_downloads, archive) = archive_named(
            "Landing.zip",
            &[
                ("index.html", "<h1>Page</h1>"),
                (".mcp.json", "{}"),
                (".git/config", "[core]"),
            ],
        );
        let workspaces = tempfile::tempdir().expect("temp dir");

        let workspace = import_workspace(&archive, workspaces.path()).expect("imported");

        let root = Path::new(&workspace.path);
        assert!(!root.join(".mcp.json").exists());
        assert!(!root.join(".git").exists());
    }

    #[test]
    fn refuses_a_file_that_is_not_a_zip_archive() {
        let downloads = tempfile::tempdir().expect("temp dir");
        let not_a_zip = downloads.path().join("notes.zip");
        fs::write(&not_a_zip, "plain text").expect("file");
        let workspaces = tempfile::tempdir().expect("temp dir");

        let result = import_workspace(&not_a_zip, workspaces.path());

        assert!(is_not_an_archive(&result));
    }

    #[test]
    fn refuses_an_archive_without_a_page() {
        let (_downloads, archive) = archive_named("Photos.zip", &[("photo.txt", "pixels")]);
        let workspaces = tempfile::tempdir().expect("temp dir");

        let result = import_workspace(&archive, workspaces.path());

        assert!(is_not_an_archive(&result));
        assert!(!workspaces.path().join("Photos").exists());
    }

    #[test]
    fn refuses_an_archive_that_would_write_outside_the_workspace_and_leaves_nothing_behind() {
        let (_downloads, archive) = archive_named(
            "Landing.zip",
            &[
                ("index.html", "<h1>Page</h1>"),
                ("../escaped.txt", "outside"),
            ],
        );
        let workspaces = tempfile::tempdir().expect("temp dir");

        let result = import_workspace(&archive, workspaces.path());

        assert!(is_not_an_archive(&result));
        assert!(!workspaces.path().join("Landing").exists());
        assert!(!workspaces.path().join("escaped.txt").exists());
    }

    #[test]
    fn uses_a_plain_name_when_the_file_name_cannot_be_a_workspace_name() {
        let (_downloads, archive) = archive_named(".zip", &[("index.html", "<h1>Page</h1>")]);
        let workspaces = tempfile::tempdir().expect("temp dir");

        let workspace = import_workspace(&archive, workspaces.path()).expect("imported");

        assert_eq!(workspace.name, "Imported workspace");
    }
}
