use std::fs;
use std::path::Path;

use percent_encoding::percent_decode_str;
use tauri::Url;

use super::data_url::{decode_data_url, is_data_url};
use super::skip::SkipReason;
use crate::error::{AppError, WorkspaceCode};
use crate::preview::is_workspace_url;
use crate::workspace::paths::resolve_existing;

const MAX_IMAGE_BYTES: u64 = 20 * 1024 * 1024;

pub fn load_image_bytes(url: &str, workspace_root: &Path) -> Result<Vec<u8>, SkipReason> {
    if is_data_url(url) {
        let bytes = decode_data_url(url)?;
        return ensure_size_allowed(bytes.len() as u64).map(|()| bytes);
    }

    let address = Url::parse(url).map_err(|_| SkipReason::NotFound)?;
    if !is_workspace_url(&address) {
        return Err(SkipReason::RemoteNotAllowed);
    }
    read_workspace_image(&address, workspace_root)
}

fn read_workspace_image(address: &Url, workspace_root: &Path) -> Result<Vec<u8>, SkipReason> {
    let decoded_path = percent_decode_str(address.path())
        .decode_utf8()
        .map_err(|_| SkipReason::NotFound)?;
    let relative = decoded_path.trim_start_matches('/');

    let file = resolve_existing(workspace_root, relative).map_err(|error| skip_reason(&error))?;
    let size = fs::metadata(&file).map_err(|_| SkipReason::NotFound)?.len();
    ensure_size_allowed(size)?;

    fs::read(file).map_err(|_| SkipReason::NotFound)
}

fn ensure_size_allowed(size_in_bytes: u64) -> Result<(), SkipReason> {
    if size_in_bytes > MAX_IMAGE_BYTES {
        Err(SkipReason::TooLarge)
    } else {
        Ok(())
    }
}

fn skip_reason(error: &AppError) -> SkipReason {
    match error {
        AppError::Workspace {
            code: WorkspaceCode::OutsideRoot,
            ..
        } => SkipReason::OutsideWorkspace,
        _ => SkipReason::NotFound,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::workspace::paths::canonical_folder;
    use std::path::PathBuf;
    use tempfile::TempDir;

    struct Workspace {
        _parent: TempDir,
        root: PathBuf,
    }

    fn workspace() -> Workspace {
        let parent = tempfile::tempdir().expect("temp dir");
        let root = parent.path().join("workspace");
        fs::create_dir_all(root.join("my images")).expect("folders");
        fs::write(root.join("my images/photo.png"), b"png bytes").expect("image");
        fs::write(parent.path().join("secret.png"), b"secret").expect("outside file");

        Workspace {
            root: canonical_folder(&root).expect("canonical root"),
            _parent: parent,
        }
    }

    #[test]
    fn reads_a_workspace_image_from_either_form_of_the_workspace_address() {
        let workspace = workspace();

        for url in [
            "http://m2f.localhost/my%20images/photo.png",
            "m2f://localhost/my%20images/photo.png",
        ] {
            assert_eq!(
                load_image_bytes(url, &workspace.root),
                Ok(b"png bytes".to_vec()),
                "{url}"
            );
        }
    }

    #[test]
    fn reads_a_data_url_without_touching_the_disk() {
        let workspace = workspace();

        assert_eq!(
            load_image_bytes("data:image/png;base64,aGVsbG8=", &workspace.root),
            Ok(b"hello".to_vec())
        );
    }

    #[test]
    fn never_downloads_a_remote_image() {
        let workspace = workspace();

        assert_eq!(
            load_image_bytes("https://example.com/photo.png", &workspace.root),
            Err(SkipReason::RemoteNotAllowed)
        );
    }

    #[test]
    fn refuses_an_image_outside_the_workspace() {
        let workspace = workspace();

        assert_eq!(
            load_image_bytes("http://m2f.localhost/..%2Fsecret.png", &workspace.root),
            Err(SkipReason::OutsideWorkspace)
        );
    }

    #[test]
    fn reports_a_missing_image() {
        let workspace = workspace();

        assert_eq!(
            load_image_bytes("http://m2f.localhost/missing.png", &workspace.root),
            Err(SkipReason::NotFound)
        );
    }

    #[test]
    fn refuses_data_that_is_too_large() {
        assert_eq!(
            ensure_size_allowed(MAX_IMAGE_BYTES + 1),
            Err(SkipReason::TooLarge)
        );
        assert_eq!(ensure_size_allowed(MAX_IMAGE_BYTES), Ok(()));
    }
}
