use std::fs::{self, File};
use std::io;
use std::path::{Path, PathBuf};

use zip::write::SimpleFileOptions;
use zip::ZipWriter;

use super::left_out::is_left_out;
use crate::error::{AppError, AppResult, WorkspaceCode};

pub fn export_workspace(root: &Path, archive: &Path) -> AppResult<()> {
    let described = archive.display().to_string();
    let failed = |error: io::Error| AppError::from_io(&error, &described);
    let not_written = || AppError::workspace(WorkspaceCode::ReadWriteFailed, &described);

    let created = File::create(archive).map_err(failed)?;
    let archive_itself = dunce::canonicalize(archive).map_err(failed)?;
    let mut files = Vec::new();
    collect_files(root, root, &archive_itself, &mut files).map_err(failed)?;
    files.sort();

    let mut writer = ZipWriter::new(created);
    for relative in files {
        writer
            .start_file(entry_name(&relative), SimpleFileOptions::default())
            .map_err(|_| not_written())?;
        let mut file = File::open(root.join(&relative)).map_err(failed)?;
        io::copy(&mut file, &mut writer).map_err(failed)?;
    }
    writer.finish().map_err(|_| not_written())?;
    Ok(())
}

fn collect_files(
    root: &Path,
    folder: &Path,
    archive_itself: &Path,
    files: &mut Vec<PathBuf>,
) -> io::Result<()> {
    for entry in fs::read_dir(folder)? {
        let entry = entry?;
        let path = entry.path();
        let Ok(relative) = path.strip_prefix(root) else {
            continue;
        };
        if is_left_out(relative) {
            continue;
        }

        let file_type = entry.file_type()?;
        if file_type.is_dir() {
            collect_files(root, &path, archive_itself, files)?;
        } else if file_type.is_file() && !is_same_file(&path, archive_itself) {
            files.push(relative.to_path_buf());
        }
    }
    Ok(())
}

fn is_same_file(path: &Path, archive_itself: &Path) -> bool {
    dunce::canonicalize(path).is_ok_and(|canonical| canonical == archive_itself)
}

fn entry_name(relative: &Path) -> String {
    relative
        .components()
        .map(|component| component.as_os_str().to_string_lossy())
        .collect::<Vec<_>>()
        .join("/")
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;
    use zip::ZipArchive;

    fn workspace_with(files: &[(&str, &str)]) -> TempDir {
        let workspace = tempfile::tempdir().expect("temp dir");
        for (relative, contents) in files {
            let path = workspace.path().join(relative);
            fs::create_dir_all(path.parent().expect("parent")).expect("folder");
            fs::write(path, contents).expect("file");
        }
        workspace
    }

    fn entry_names(archive: &Path) -> Vec<String> {
        let mut opened = ZipArchive::new(File::open(archive).expect("archive")).expect("zip");
        (0..opened.len())
            .map(|index| {
                opened
                    .by_index(index)
                    .expect("entry")
                    .name()
                    .expect("name")
                    .into_owned()
            })
            .collect()
    }

    #[test]
    fn exports_the_page_its_files_and_the_snapshots() {
        let workspace = workspace_with(&[
            ("index.html", "<h1>Page</h1>"),
            ("styles/site.css", "h1 {}"),
            (".m2f/snapshots/1/index.html", "<h1>Before</h1>"),
        ]);
        let downloads = tempfile::tempdir().expect("temp dir");
        let archive = downloads.path().join("Landing.zip");

        export_workspace(workspace.path(), &archive).expect("exported");

        assert_eq!(
            entry_names(&archive),
            [
                ".m2f/snapshots/1/index.html",
                "index.html",
                "styles/site.css"
            ]
        );
    }

    #[test]
    fn leaves_out_what_belongs_to_this_computer() {
        let workspace = workspace_with(&[
            ("index.html", "<h1>Page</h1>"),
            (".mcp.json", "{}"),
            (".git/config", "[core]"),
            ("node_modules/package/index.js", ""),
        ]);
        let downloads = tempfile::tempdir().expect("temp dir");
        let archive = downloads.path().join("Landing.zip");

        export_workspace(workspace.path(), &archive).expect("exported");

        assert_eq!(entry_names(&archive), ["index.html"]);
    }

    #[test]
    fn does_not_put_the_archive_into_itself_when_saved_inside_the_workspace() {
        let workspace = workspace_with(&[("index.html", "<h1>Page</h1>")]);
        let archive = workspace.path().join("Landing.zip");

        export_workspace(workspace.path(), &archive).expect("exported");

        assert_eq!(entry_names(&archive), ["index.html"]);
    }

    #[test]
    fn reports_a_place_that_cannot_be_written() {
        let workspace = workspace_with(&[("index.html", "<h1>Page</h1>")]);
        let archive = workspace.path().join("missing-folder").join("Landing.zip");

        let result = export_workspace(workspace.path(), &archive);

        assert!(matches!(
            result,
            Err(AppError::Workspace {
                code: WorkspaceCode::NotFound,
                ..
            })
        ));
    }
}
