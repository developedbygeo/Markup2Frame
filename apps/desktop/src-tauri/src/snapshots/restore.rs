use std::fs;
use std::path::Path;

use super::files::{copy_files, files_below, io_error};
use super::store::{capture_snapshot, existing_snapshot_folder, remove_old_snapshots};
use crate::error::AppResult;

pub fn restore_snapshot(root: &Path, id: &str, now: u64) -> AppResult<()> {
    let snapshot_folder = existing_snapshot_folder(root, id)?;
    capture_snapshot(root, now)?;

    let snapshot_files = files_below(&snapshot_folder)?;
    for file in files_below(root)? {
        if !snapshot_files.contains(&file) {
            let added_later = root.join(file);
            fs::remove_file(&added_later).map_err(|error| io_error(&error, &added_later))?;
        }
    }
    copy_files(&snapshot_folder, root, &snapshot_files)?;

    remove_old_snapshots(root)
}

#[cfg(test)]
mod tests {
    use super::super::store::testing::{read_page, workspace_with_page, write_page};
    use super::super::store::{list_snapshots, save_snapshot, KEPT_SNAPSHOTS};
    use super::*;
    use crate::error::{AppError, WorkspaceCode};

    #[test]
    fn brings_back_the_files_of_the_snapshot() {
        let workspace = workspace_with_page("<p>sent</p>");
        save_snapshot(workspace.path(), 1_000).expect("saved");
        write_page(workspace.path(), "<p>edited by an agent</p>");

        restore_snapshot(workspace.path(), "1000", 2_000).expect("restored");

        assert_eq!(read_page(workspace.path()), "<p>sent</p>");
    }

    #[test]
    fn removes_files_added_after_the_snapshot() {
        let workspace = workspace_with_page("<p>sent</p>");
        save_snapshot(workspace.path(), 1_000).expect("saved");
        fs::write(workspace.path().join("added.css"), "body {}").expect("added");

        restore_snapshot(workspace.path(), "1000", 2_000).expect("restored");

        assert!(!workspace.path().join("added.css").exists());
    }

    #[test]
    fn brings_back_files_deleted_after_the_snapshot() {
        let workspace = workspace_with_page("<p>sent</p>");
        save_snapshot(workspace.path(), 1_000).expect("saved");
        fs::remove_file(workspace.path().join("index.html")).expect("deleted");

        restore_snapshot(workspace.path(), "1000", 2_000).expect("restored");

        assert_eq!(read_page(workspace.path()), "<p>sent</p>");
    }

    #[test]
    fn saves_the_current_files_first_so_the_restore_can_be_undone() {
        let workspace = workspace_with_page("<p>sent</p>");
        save_snapshot(workspace.path(), 1_000).expect("saved");
        write_page(workspace.path(), "<p>edited by an agent</p>");

        restore_snapshot(workspace.path(), "1000", 2_000).expect("restored");
        restore_snapshot(workspace.path(), "2000", 3_000).expect("restore undone");

        assert_eq!(read_page(workspace.path()), "<p>edited by an agent</p>");
    }

    #[test]
    fn leaves_folders_the_app_and_tools_own_alone() {
        let workspace = workspace_with_page("<p>sent</p>");
        save_snapshot(workspace.path(), 1_000).expect("saved");
        fs::create_dir_all(workspace.path().join(".git")).expect("folder");
        fs::write(workspace.path().join(".git/HEAD"), "ref").expect("git file");

        restore_snapshot(workspace.path(), "1000", 2_000).expect("restored");

        assert!(workspace.path().join(".git/HEAD").is_file());
    }

    #[test]
    fn can_restore_the_oldest_snapshot_when_the_list_is_full() {
        let workspace = workspace_with_page("<p>0</p>");
        for number in 1..=KEPT_SNAPSHOTS as u64 {
            write_page(workspace.path(), &format!("<p>{number}</p>"));
            save_snapshot(workspace.path(), number).expect("saved");
        }
        write_page(workspace.path(), "<p>edited by an agent</p>");

        restore_snapshot(workspace.path(), "1", 1_000).expect("restored");

        assert_eq!(read_page(workspace.path()), "<p>1</p>");
        assert_eq!(
            list_snapshots(workspace.path()).map(|all| all.len()),
            Ok(KEPT_SNAPSHOTS)
        );
    }

    #[test]
    fn changes_nothing_when_the_snapshot_does_not_exist() {
        let workspace = workspace_with_page("<p>current</p>");

        let result = restore_snapshot(workspace.path(), "1000", 2_000);

        assert_eq!(
            result,
            Err(AppError::workspace(WorkspaceCode::SnapshotNotFound, "1000"))
        );
        assert_eq!(read_page(workspace.path()), "<p>current</p>");
        assert_eq!(list_snapshots(workspace.path()), Ok(Vec::new()));
    }
}
