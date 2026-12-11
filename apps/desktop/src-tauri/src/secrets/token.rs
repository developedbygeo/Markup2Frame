use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use serde::Serialize;

use super::store::SecretStore;

const BRIDGE_TOKEN_ID: &str = "bridge-token";
const TOKEN_BYTES: usize = 32;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BridgeToken {
    pub value: String,
    pub is_saved: bool,
}

pub fn load_or_create_bridge_token(store: &dyn SecretStore) -> BridgeToken {
    match store.read(BRIDGE_TOKEN_ID) {
        Some(value) => BridgeToken {
            value,
            is_saved: true,
        },
        None => regenerate_bridge_token(store),
    }
}

pub fn regenerate_bridge_token(store: &dyn SecretStore) -> BridgeToken {
    let value = generate_token();
    let is_saved = store.save(BRIDGE_TOKEN_ID, &value);

    BridgeToken { value, is_saved }
}

fn generate_token() -> String {
    let mut random_bytes = [0_u8; TOKEN_BYTES];
    getrandom::fill(&mut random_bytes).expect("the operating system provides random bytes");

    URL_SAFE_NO_PAD.encode(random_bytes)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::secrets::store::testing::{MemoryStore, UnavailableStore};

    const BASE64URL_LENGTH_OF_32_BYTES: usize = 43;

    #[test]
    fn generates_256_bits_as_url_safe_text() {
        let token = generate_token();

        assert_eq!(token.len(), BASE64URL_LENGTH_OF_32_BYTES);
        assert!(token
            .chars()
            .all(|character| character.is_ascii_alphanumeric() || "-_".contains(character)));
    }

    #[test]
    fn generates_a_different_token_every_time() {
        assert_ne!(generate_token(), generate_token());
    }

    #[test]
    fn saves_a_new_token_on_first_launch() {
        let store = MemoryStore::default();

        let token = load_or_create_bridge_token(&store);

        assert!(token.is_saved);
        assert_eq!(store.read(BRIDGE_TOKEN_ID), Some(token.value));
    }

    #[test]
    fn reuses_the_saved_token_on_later_launches() {
        let store = MemoryStore::default();
        let first_launch = load_or_create_bridge_token(&store);

        let second_launch = load_or_create_bridge_token(&store);

        assert_eq!(second_launch, first_launch);
    }

    #[test]
    fn replaces_the_saved_token_when_regenerating() {
        let store = MemoryStore::default();
        let original = load_or_create_bridge_token(&store);

        let regenerated = regenerate_bridge_token(&store);

        assert_ne!(regenerated.value, original.value);
        assert_eq!(load_or_create_bridge_token(&store), regenerated);
    }

    #[test]
    fn keeps_the_token_in_memory_when_the_keychain_is_unavailable() {
        let token = load_or_create_bridge_token(&UnavailableStore);

        assert!(!token.is_saved);
        assert_eq!(token.value.len(), BASE64URL_LENGTH_OF_32_BYTES);
    }
}
