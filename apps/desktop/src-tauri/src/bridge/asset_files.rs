use std::path::{Path, PathBuf};

const DIGEST_LENGTH: usize = 64;
const STORED_TYPES: &[(&str, &str)] = &[
    ("png", "image/png"),
    ("jpg", "image/jpeg"),
    ("gif", "image/gif"),
];

pub struct AssetFile {
    pub path: PathBuf,
    pub mime: &'static str,
}

pub fn find_asset_file(asset_folder: &Path, digest: &str) -> Option<AssetFile> {
    if !is_sha256_digest(digest) {
        return None;
    }

    STORED_TYPES.iter().find_map(|(extension, mime)| {
        let path = asset_folder.join(format!("{digest}.{extension}"));
        path.is_file().then_some(AssetFile { path, mime })
    })
}

fn is_sha256_digest(text: &str) -> bool {
    text.len() == DIGEST_LENGTH
        && text
            .chars()
            .all(|character| matches!(character, '0'..='9' | 'a'..='f'))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    const DIGEST: &str = "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824";

    #[test]
    fn finds_a_stored_asset_and_its_type() {
        let folder = tempfile::tempdir().expect("temp dir");
        fs::write(folder.path().join(format!("{DIGEST}.jpg")), b"jpeg").expect("file");

        let asset = find_asset_file(folder.path(), DIGEST).expect("found");

        assert_eq!(asset.mime, "image/jpeg");
        assert_eq!(fs::read(asset.path).expect("readable"), b"jpeg");
    }

    #[test]
    fn finds_nothing_for_an_unknown_digest() {
        let folder = tempfile::tempdir().expect("temp dir");

        assert!(find_asset_file(folder.path(), DIGEST).is_none());
    }

    #[test]
    fn refuses_anything_that_is_not_a_digest() {
        let folder = tempfile::tempdir().expect("temp dir");
        fs::write(folder.path().join("secret.png"), b"secret").expect("file");

        for not_a_digest in [
            "secret",
            "../secret",
            "",
            &DIGEST.to_uppercase(),
            &DIGEST[1..],
        ] {
            assert!(
                find_asset_file(folder.path(), not_a_digest).is_none(),
                "{not_a_digest}"
            );
        }
    }
}
