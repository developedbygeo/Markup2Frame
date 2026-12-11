use std::path::PathBuf;
use std::sync::{PoisonError, RwLock};

use crate::error::{AppError, AppResult, WorkspaceCode};

#[derive(Default)]
pub struct ActiveWorkspace {
    root: RwLock<Option<PathBuf>>,
}

impl ActiveWorkspace {
    pub fn open(&self, root: PathBuf) {
        *self.root.write().unwrap_or_else(PoisonError::into_inner) = Some(root);
    }

    pub fn root(&self) -> AppResult<PathBuf> {
        self.root
            .read()
            .unwrap_or_else(PoisonError::into_inner)
            .clone()
            .ok_or_else(|| AppError::workspace(WorkspaceCode::NoneOpen, ""))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reports_that_no_workspace_is_open() {
        let workspace = ActiveWorkspace::default();

        assert_eq!(
            workspace.root(),
            Err(AppError::workspace(WorkspaceCode::NoneOpen, ""))
        );
    }

    #[test]
    fn returns_the_root_that_was_opened() {
        let workspace = ActiveWorkspace::default();

        workspace.open(PathBuf::from("designs/landing"));

        assert_eq!(workspace.root(), Ok(PathBuf::from("designs/landing")));
    }
}
