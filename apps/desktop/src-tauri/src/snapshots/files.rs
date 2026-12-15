use std::ffi::OsStr;
use std::fs;
use std::path::{Path, PathBuf};

use crate::error::{AppError, AppResult};
use crate::workspace::IGNORED_FOLDERS;

pub fn files_below(folder: &Path) -> AppResult<Vec<PathBuf>> {
    let mut files = Vec::new();
    collect_files(folder, Path::new(""), &mut files)?;
    files.sort();
    Ok(files)
}

pub fn copy_files(from: &Path, to: &Path, files: &[PathBuf]) -> AppResult<()> {
    for file in files {
        let target = to.join(file);
        if let Some(parent) = target.parent() {
            fs::create_dir_all(parent).map_err(|error| io_error(&error, parent))?;
        }
        fs::copy(from.join(file), &target).map_err(|error| io_error(&error, &target))?;
    }
    Ok(())
}

pub fn hold_the_same_files(first: &Path, second: &Path) -> AppResult<bool> {
    let files = files_below(first)?;
    if files != files_below(second)? {
        return Ok(false);
    }
    for file in &files {
        if read(&first.join(file))? != read(&second.join(file))? {
            return Ok(false);
        }
    }
    Ok(true)
}

pub fn io_error(error: &std::io::Error, path: &Path) -> AppError {
    AppError::from_io(error, path.display().to_string())
}

fn collect_files(folder: &Path, relative: &Path, files: &mut Vec<PathBuf>) -> AppResult<()> {
    let listed = folder.join(relative);
    let entries = fs::read_dir(&listed).map_err(|error| io_error(&error, &listed))?;

    for entry in entries {
        let entry = entry.map_err(|error| io_error(&error, &listed))?;
        let name = entry.file_name();
        if is_ignored(&name) {
            continue;
        }
        let path = relative.join(&name);
        let file_type = entry
            .file_type()
            .map_err(|error| io_error(&error, &folder.join(&path)))?;
        if file_type.is_dir() {
            collect_files(folder, &path, files)?;
        } else if file_type.is_file() {
            files.push(path);
        }
    }
    Ok(())
}

fn is_ignored(name: &OsStr) -> bool {
    IGNORED_FOLDERS
        .iter()
        .any(|ignored| name == OsStr::new(ignored))
}

fn read(path: &Path) -> AppResult<Vec<u8>> {
    fs::read(path).map_err(|error| io_error(&error, path))
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;

    fn folder_with(files: &[(&str, &str)]) -> TempDir {
        let folder = tempfile::tempdir().expect("temp dir");
        for (relative, contents) in files {
            let path = folder.path().join(relative);
            fs::create_dir_all(path.parent().expect("parent")).expect("folders");
            fs::write(path, contents).expect("file");
        }
        folder
    }

    #[test]
    fn lists_files_in_subfolders_in_a_stable_order() {
        let folder = folder_with(&[("styles/site.css", ""), ("index.html", "")]);

        assert_eq!(
            files_below(folder.path()),
            Ok(vec![
                PathBuf::from("index.html"),
                Path::new("styles").join("site.css")
            ])
        );
    }

    #[test]
    fn leaves_out_folders_the_app_and_tools_own() {
        let folder = folder_with(&[
            ("index.html", ""),
            (".m2f/snapshots/1/index.html", ""),
            (".git/index", ""),
            ("site/node_modules/pkg/index.js", ""),
        ]);

        assert_eq!(
            files_below(folder.path()),
            Ok(vec![PathBuf::from("index.html")])
        );
    }

    #[cfg(unix)]
    #[test]
    fn leaves_out_symlinks() {
        let folder = folder_with(&[("index.html", "")]);
        let outside = folder_with(&[("secret.txt", "secret")]);
        std::os::unix::fs::symlink(
            outside.path().join("secret.txt"),
            folder.path().join("link.txt"),
        )
        .expect("symlink");

        assert_eq!(
            files_below(folder.path()),
            Ok(vec![PathBuf::from("index.html")])
        );
    }

    #[test]
    fn copies_files_and_creates_their_folders() {
        let source = folder_with(&[("styles/site.css", "body {}")]);
        let target = folder_with(&[]);
        let files = files_below(source.path()).expect("listed");

        copy_files(source.path(), target.path(), &files).expect("copied");

        assert_eq!(
            fs::read_to_string(target.path().join("styles/site.css")).ok(),
            Some("body {}".to_string())
        );
    }

    #[test]
    fn tells_whether_two_folders_hold_the_same_files() {
        let page = folder_with(&[("index.html", "<p>one</p>")]);
        let same_page = folder_with(&[("index.html", "<p>one</p>")]);
        let edited_page = folder_with(&[("index.html", "<p>two</p>")]);
        let page_with_styles = folder_with(&[("index.html", "<p>one</p>"), ("site.css", "")]);

        assert_eq!(hold_the_same_files(page.path(), same_page.path()), Ok(true));
        assert_eq!(
            hold_the_same_files(page.path(), edited_page.path()),
            Ok(false)
        );
        assert_eq!(
            hold_the_same_files(page.path(), page_with_styles.path()),
            Ok(false)
        );
    }
}
