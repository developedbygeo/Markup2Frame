use std::fs;
use std::path::{Path, PathBuf};

use sha2::{Digest, Sha256};

use super::prepared::PreparedImage;
use crate::error::{AppError, AppResult, AssetCode};

const ASSET_ID_PREFIX: &str = "sha256:";

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct StoredAsset {
    pub id: String,
    pub mime: &'static str,
    pub width: u32,
    pub height: u32,
}

pub struct AssetCache {
    folder: PathBuf,
}

impl AssetCache {
    pub fn in_folder(folder: &Path) -> AppResult<Self> {
        fs::create_dir_all(folder).map_err(|_| cache_unavailable(folder))?;
        Ok(Self {
            folder: folder.to_path_buf(),
        })
    }

    pub fn store(&self, image: &PreparedImage) -> AppResult<StoredAsset> {
        let digest = hex_digest(&image.bytes);
        let file = self
            .folder
            .join(format!("{digest}.{}", image.format.extension()));

        if !file.is_file() {
            fs::write(&file, &image.bytes).map_err(|_| cache_unavailable(&self.folder))?;
        }
        Ok(StoredAsset {
            id: format!("{ASSET_ID_PREFIX}{digest}"),
            mime: image.format.mime(),
            width: image.width,
            height: image.height,
        })
    }
}

fn hex_digest(bytes: &[u8]) -> String {
    Sha256::digest(bytes)
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect()
}

fn cache_unavailable(folder: &Path) -> AppError {
    AppError::asset(AssetCode::CacheUnavailable, folder.display().to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assets::prepared::StoredFormat;

    const HELLO_SHA256: &str = "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824";

    fn hello_image() -> PreparedImage {
        PreparedImage {
            bytes: b"hello".to_vec(),
            format: StoredFormat::Jpeg,
            width: 3,
            height: 2,
        }
    }

    #[test]
    fn names_the_asset_after_the_hash_of_its_bytes() {
        let folder = tempfile::tempdir().expect("temp dir");
        let cache = AssetCache::in_folder(folder.path()).expect("cache");

        let stored = cache.store(&hello_image()).expect("stored");

        assert_eq!(
            stored,
            StoredAsset {
                id: format!("sha256:{HELLO_SHA256}"),
                mime: "image/jpeg",
                width: 3,
                height: 2
            }
        );
        assert_eq!(
            fs::read(folder.path().join(format!("{HELLO_SHA256}.jpg"))).expect("file"),
            b"hello"
        );
    }

    #[test]
    fn stores_the_same_image_only_once() {
        let folder = tempfile::tempdir().expect("temp dir");
        let cache = AssetCache::in_folder(folder.path()).expect("cache");

        let first = cache.store(&hello_image()).expect("stored");
        let second = cache.store(&hello_image()).expect("stored again");

        assert_eq!(first, second);
        assert_eq!(fs::read_dir(folder.path()).expect("listing").count(), 1);
    }

    #[test]
    fn creates_the_cache_folder_when_it_is_missing() {
        let parent = tempfile::tempdir().expect("temp dir");
        let folder = parent.path().join("cache").join("assets");

        AssetCache::in_folder(&folder).expect("cache");

        assert!(folder.is_dir());
    }

    #[test]
    fn reports_a_folder_that_cannot_be_used() {
        let parent = tempfile::tempdir().expect("temp dir");
        let blocking_file = parent.path().join("not-a-folder");
        fs::write(&blocking_file, "x").expect("file");

        let result = AssetCache::in_folder(&blocking_file.join("assets"));

        assert!(matches!(
            result,
            Err(AppError::Asset {
                code: AssetCode::CacheUnavailable,
                ..
            })
        ));
    }
}
