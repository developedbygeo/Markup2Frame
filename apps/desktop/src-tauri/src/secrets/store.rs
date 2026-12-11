use keyring::Entry;

const KEYCHAIN_SERVICE: &str = "dev.markup2frame.desktop";

pub trait SecretStore: Send + Sync {
    fn read(&self, secret_id: &str) -> Option<String>;

    fn save(&self, secret_id: &str, value: &str) -> bool;
}

pub struct Keychain;

impl SecretStore for Keychain {
    fn read(&self, secret_id: &str) -> Option<String> {
        Entry::new(KEYCHAIN_SERVICE, secret_id)
            .and_then(|entry| entry.get_password())
            .ok()
    }

    fn save(&self, secret_id: &str, value: &str) -> bool {
        Entry::new(KEYCHAIN_SERVICE, secret_id)
            .and_then(|entry| entry.set_password(value))
            .is_ok()
    }
}

#[cfg(test)]
pub mod testing {
    use super::SecretStore;
    use std::collections::HashMap;
    use std::sync::Mutex;

    #[derive(Default)]
    pub struct MemoryStore {
        secrets: Mutex<HashMap<String, String>>,
    }

    impl SecretStore for MemoryStore {
        fn read(&self, secret_id: &str) -> Option<String> {
            self.secrets.lock().expect("lock").get(secret_id).cloned()
        }

        fn save(&self, secret_id: &str, value: &str) -> bool {
            self.secrets
                .lock()
                .expect("lock")
                .insert(secret_id.to_string(), value.to_string());
            true
        }
    }

    pub struct UnavailableStore;

    impl SecretStore for UnavailableStore {
        fn read(&self, _secret_id: &str) -> Option<String> {
            None
        }

        fn save(&self, _secret_id: &str, _value: &str) -> bool {
            false
        }
    }
}
