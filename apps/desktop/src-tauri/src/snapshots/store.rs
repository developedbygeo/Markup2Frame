use std::fs;
use std::path::{Path, PathBuf};

use serde::Serialize;

use super::files::{copy_files, files_below, hold_the_same_files, io_error};
use crate::error::{AppError, AppResult, WorkspaceCode};

const SNAPSHOTS_FOLDER: &str = ".m2f/snapshots";
const UNFINISHED_SUFFIX: &str = ".partial";
pub const KEPT_SNAPSHOTS: usize = 20;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Snapshot {
    pub id: String,
    pub created_at: u64,
    pub file_count: usize,
}

pub fn list_snapshots(root: &Path) -> AppResult<Vec<Snapshot>> {
    let mut created_at_times = created_at_times(root)?;
    created_at_times.sort_unstable_by(|older, newer| newer.cmp(older));

    created_at_times
        .into_iter()
        .map(|created_at| {
            let folder = folder_of(root, created_at);
            Ok(Snapshot {
                id: created_at.to_string(),
                created_at,
                file_count: files_below(&folder)?.len(),
            })
        })
        .collect()
}

pub fn save_snapshot(root: &Path, now: u64) -> AppResult<Option<Snapshot>> {
    let saved = capture_snapshot(root, now)?;
    remove_old_snapshots(root)?;
    Ok(saved)
}

pub fn capture_snapshot(root: &Path, now: u64) -> AppResult<Option<Snapshot>> {
    let existing = created_at_times(root)?;
    if let Some(latest) = existing.iter().max() {
        if hold_the_same_files(root, &folder_of(root, *latest))? {
            return Ok(None);
        }
    }

    let created_at = first_unused_time(&existing, now);
    let folder = folder_of(root, created_at);
    let unfinished = unfinished_folder_of(root, created_at);
    let files = files_below(root)?;

    remove_folder_if_present(&unfinished)?;
    fs::create_dir_all(&unfinished).map_err(|error| io_error(&error, &unfinished))?;
    copy_files(root, &unfinished, &files)?;
    fs::rename(&unfinished, &folder).map_err(|error| io_error(&error, &folder))?;

    Ok(Some(Snapshot {
        id: created_at.to_string(),
        created_at,
        file_count: files.len(),
    }))
}

pub fn remove_old_snapshots(root: &Path) -> AppResult<()> {
    let mut created_at_times = created_at_times(root)?;
    created_at_times.sort_unstable_by(|older, newer| newer.cmp(older));

    for created_at in created_at_times.into_iter().skip(KEPT_SNAPSHOTS) {
        remove_folder_if_present(&folder_of(root, created_at))?;
    }
    Ok(())
}

pub fn existing_snapshot_folder(root: &Path, id: &str) -> AppResult<PathBuf> {
    let not_found = || AppError::workspace(WorkspaceCode::SnapshotNotFound, id);
    let names_a_snapshot = !id.is_empty() && id.bytes().all(|byte| byte.is_ascii_digit());
    if !names_a_snapshot {
        return Err(not_found());
    }

    let folder = root.join(SNAPSHOTS_FOLDER).join(id);
    if folder.is_dir() {
        Ok(folder)
    } else {
        Err(not_found())
    }
}

fn created_at_times(root: &Path) -> AppResult<Vec<u64>> {
    let folder = root.join(SNAPSHOTS_FOLDER);
    if !folder.is_dir() {
        return Ok(Vec::new());
    }

    let entries = fs::read_dir(&folder).map_err(|error| io_error(&error, &folder))?;
    let mut created_at_times = Vec::new();
    for entry in entries {
        let entry = entry.map_err(|error| io_error(&error, &folder))?;
        let created_at = entry.file_name().to_string_lossy().parse::<u64>();
        if let (Ok(created_at), true) = (created_at, entry.path().is_dir()) {
            created_at_times.push(created_at);
        }
    }
    Ok(created_at_times)
}

fn first_unused_time(existing: &[u64], now: u64) -> u64 {
    let latest = existing.iter().max().copied().unwrap_or(0);
    now.max(latest + 1)
}

fn folder_of(root: &Path, created_at: u64) -> PathBuf {
    root.join(SNAPSHOTS_FOLDER).join(created_at.to_string())
}

fn unfinished_folder_of(root: &Path, created_at: u64) -> PathBuf {
    root.join(SNAPSHOTS_FOLDER)
        .join(format!("{created_at}{UNFINISHED_SUFFIX}"))
}

fn remove_folder_if_present(folder: &Path) -> AppResult<()> {
    if folder.exists() {
        fs::remove_dir_all(folder).map_err(|error| io_error(&error, folder))?;
    }
    Ok(())
}

#[cfg(test)]
pub mod testing {
    use std::fs;
    use std::path::Path;

    use tempfile::TempDir;

    pub fn workspace_with_page(html: &str) -> TempDir {
        let workspace = tempfile::tempdir().expect("temp dir");
        write_page(workspace.path(), html);
        workspace
    }

    pub fn write_page(root: &Path, html: &str) {
        fs::write(root.join("index.html"), html).expect("page written");
    }

    pub fn read_page(root: &Path) -> String {
        fs::read_to_string(root.join("index.html")).expect("page read")
    }
}

#[cfg(test)]
mod tests {
    use super::testing::{workspace_with_page, write_page};
    use super::*;

    fn ids_of(snapshots: &[Snapshot]) -> Vec<&str> {
        snapshots
            .iter()
            .map(|snapshot| snapshot.id.as_str())
            .collect()
    }

    #[test]
    fn has_no_snapshots_before_the_first_one_is_saved() {
        let workspace = workspace_with_page("<p>one</p>");

        assert_eq!(list_snapshots(workspace.path()), Ok(Vec::new()));
    }

    #[test]
    fn saves_a_copy_of_the_workspace_files() {
        let workspace = workspace_with_page("<p>one</p>");
        fs::create_dir_all(workspace.path().join("styles")).expect("folder");
        fs::write(workspace.path().join("styles/site.css"), "body {}").expect("styles");

        let saved = save_snapshot(workspace.path(), 1_000).expect("saved");

        assert_eq!(
            saved,
            Some(Snapshot {
                id: "1000".to_string(),
                created_at: 1_000,
                file_count: 2
            })
        );
        let folder = existing_snapshot_folder(workspace.path(), "1000").expect("folder");
        assert_eq!(
            fs::read_to_string(folder.join("styles/site.css")).ok(),
            Some("body {}".to_string())
        );
    }

    #[test]
    fn lists_the_newest_snapshot_first() {
        let workspace = workspace_with_page("<p>one</p>");
        save_snapshot(workspace.path(), 1_000).expect("saved");
        write_page(workspace.path(), "<p>two</p>");
        save_snapshot(workspace.path(), 2_000).expect("saved");

        let snapshots = list_snapshots(workspace.path()).expect("listed");

        assert_eq!(ids_of(&snapshots), ["2000", "1000"]);
    }

    #[test]
    fn saves_nothing_when_no_file_changed_since_the_latest_snapshot() {
        let workspace = workspace_with_page("<p>one</p>");
        save_snapshot(workspace.path(), 1_000).expect("saved");

        let second = save_snapshot(workspace.path(), 2_000);

        assert_eq!(second, Ok(None));
        assert_eq!(list_snapshots(workspace.path()).map(|all| all.len()), Ok(1));
    }

    #[test]
    fn gives_two_snapshots_from_the_same_moment_different_ids() {
        let workspace = workspace_with_page("<p>one</p>");
        save_snapshot(workspace.path(), 1_000).expect("saved");
        write_page(workspace.path(), "<p>two</p>");
        save_snapshot(workspace.path(), 1_000).expect("saved");

        let snapshots = list_snapshots(workspace.path()).expect("listed");

        assert_eq!(ids_of(&snapshots), ["1001", "1000"]);
    }

    #[test]
    fn keeps_only_the_most_recent_snapshots() {
        let workspace = workspace_with_page("<p>0</p>");
        let saved_count = KEPT_SNAPSHOTS as u64 + 2;
        for number in 1..=saved_count {
            write_page(workspace.path(), &format!("<p>{number}</p>"));
            save_snapshot(workspace.path(), number).expect("saved");
        }

        let snapshots = list_snapshots(workspace.path()).expect("listed");

        assert_eq!(snapshots.len(), KEPT_SNAPSHOTS);
        assert_eq!(
            snapshots.first().map(|newest| newest.created_at),
            Some(saved_count)
        );
        assert_eq!(snapshots.last().map(|oldest| oldest.created_at), Some(3));
    }

    #[test]
    fn ignores_an_unfinished_snapshot() {
        let workspace = workspace_with_page("<p>one</p>");
        fs::create_dir_all(workspace.path().join(".m2f/snapshots/500.partial")).expect("folder");

        assert_eq!(list_snapshots(workspace.path()), Ok(Vec::new()));
    }

    #[test]
    fn refuses_an_id_that_is_not_a_snapshot() {
        let workspace = workspace_with_page("<p>one</p>");
        save_snapshot(workspace.path(), 1_000).expect("saved");

        for id in ["", "2000", "../1000", "..", "1000/../.."] {
            assert_eq!(
                existing_snapshot_folder(workspace.path(), id),
                Err(AppError::workspace(WorkspaceCode::SnapshotNotFound, id)),
                "{id:?}"
            );
        }
    }
}
