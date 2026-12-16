use std::path::Path;

use sha2::{Digest, Sha256};

const ID_PREFIX: &str = "ws-";
const ID_HEX_LENGTH: usize = 16;

pub fn workspace_id(root: &Path) -> String {
    let digest: String = Sha256::digest(root.to_string_lossy().as_bytes())
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect();

    format!("{ID_PREFIX}{}", &digest[..ID_HEX_LENGTH])
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    #[test]
    fn gives_the_same_folder_the_same_id() {
        let root = PathBuf::from("designs").join("landing");

        assert_eq!(workspace_id(&root), workspace_id(&root));
    }

    #[test]
    fn gives_another_folder_another_id() {
        let landing = PathBuf::from("designs").join("landing");
        let pricing = PathBuf::from("designs").join("pricing");

        assert_ne!(workspace_id(&landing), workspace_id(&pricing));
    }

    #[test]
    fn reveals_nothing_about_the_path() {
        let id = workspace_id(&PathBuf::from("secret-client").join("landing"));

        assert_eq!(id.len(), ID_PREFIX.len() + ID_HEX_LENGTH);
        assert!(id.starts_with(ID_PREFIX));
        assert!(id[ID_PREFIX.len()..]
            .chars()
            .all(|character| character.is_ascii_hexdigit()));
    }
}
