use std::path::Path;
use std::sync::{Mutex, PoisonError};
use std::time::Duration;

use notify_debouncer_full::notify::{RecommendedWatcher, RecursiveMode};
use notify_debouncer_full::{new_debouncer, DebounceEventResult, Debouncer, RecommendedCache};

use super::changes::changed_files;
use crate::error::{AppError, AppResult, WorkspaceCode};

const DEBOUNCE: Duration = Duration::from_millis(100);

pub struct WorkspaceWatcher {
    _debouncer: Debouncer<RecommendedWatcher, RecommendedCache>,
}

impl WorkspaceWatcher {
    pub fn start(root: &Path, on_change: impl Fn(Vec<String>) + Send + 'static) -> AppResult<Self> {
        let watch_failed =
            || AppError::workspace(WorkspaceCode::WatchFailed, root.display().to_string());
        let watched_root = root.to_path_buf();

        let report_changes = move |result: DebounceEventResult| {
            let Ok(events) = result else {
                return;
            };
            let touched_paths = events
                .iter()
                .filter(|debounced| !debounced.event.kind.is_access())
                .flat_map(|debounced| debounced.event.paths.iter());

            let changed = changed_files(&watched_root, touched_paths);
            if !changed.is_empty() {
                on_change(changed);
            }
        };

        let mut debouncer =
            new_debouncer(DEBOUNCE, None, report_changes).map_err(|_| watch_failed())?;
        debouncer
            .watch(root, RecursiveMode::Recursive)
            .map_err(|_| watch_failed())?;

        Ok(Self {
            _debouncer: debouncer,
        })
    }
}

#[derive(Default)]
pub struct WatchedWorkspace {
    watcher: Mutex<Option<WorkspaceWatcher>>,
}

impl WatchedWorkspace {
    pub fn replace(&self, watcher: WorkspaceWatcher) {
        *self.watcher.lock().unwrap_or_else(PoisonError::into_inner) = Some(watcher);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::workspace::paths::canonical_folder;
    use std::fs;
    use std::path::PathBuf;
    use std::sync::mpsc::{channel, Receiver};
    use tempfile::TempDir;

    const CHANGE_TIMEOUT: Duration = Duration::from_secs(5);
    const QUIET_PERIOD: Duration = Duration::from_millis(600);

    struct WatchedFolder {
        _folder: TempDir,
        root: PathBuf,
        changes: Receiver<Vec<String>>,
        _watcher: WorkspaceWatcher,
    }

    fn watched_folder() -> WatchedFolder {
        let folder = tempfile::tempdir().expect("temp dir");
        let root = canonical_folder(folder.path()).expect("canonical root");
        fs::create_dir_all(root.join(".m2f")).expect("app folder");

        let (sender, changes) = channel();
        let watcher = WorkspaceWatcher::start(&root, move |paths| {
            let _ = sender.send(paths);
        })
        .expect("watcher started");

        WatchedFolder {
            _folder: folder,
            root,
            changes,
            _watcher: watcher,
        }
    }

    #[test]
    fn reports_a_file_written_in_the_workspace() {
        let watched = watched_folder();

        fs::write(watched.root.join("index.html"), "<p>changed</p>").expect("written");

        let changed = watched
            .changes
            .recv_timeout(CHANGE_TIMEOUT)
            .expect("a change is reported");
        assert_eq!(changed, ["index.html"]);
    }

    #[test]
    fn stays_quiet_about_files_the_app_writes_for_itself() {
        let watched = watched_folder();

        fs::write(watched.root.join(".m2f").join("tree.json"), "{}").expect("written");

        assert!(watched.changes.recv_timeout(QUIET_PERIOD).is_err());
    }

    #[test]
    fn refuses_to_watch_a_folder_that_does_not_exist() {
        let missing = PathBuf::from("this-folder-does-not-exist");

        let result = WorkspaceWatcher::start(&missing, |_| {});

        assert!(matches!(
            result,
            Err(AppError::Workspace {
                code: WorkspaceCode::WatchFailed,
                ..
            })
        ));
    }
}
