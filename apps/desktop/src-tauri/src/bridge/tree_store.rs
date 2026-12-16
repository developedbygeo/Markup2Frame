use std::collections::VecDeque;
use std::sync::{Mutex, PoisonError};

use serde_json::Value;
use sha2::{Digest, Sha256};

const KEPT_TREES: usize = 8;
const ID_PREFIX: &str = "tree-";
const ID_HEX_LENGTH: usize = 16;

struct StoredTree {
    id: String,
    tree: Value,
}

#[derive(Default)]
pub struct TreeStore {
    newest_last: Mutex<VecDeque<StoredTree>>,
}

impl TreeStore {
    pub fn add(&self, tree: Value) -> String {
        let id = id_of(&tree);
        let mut trees = self
            .newest_last
            .lock()
            .unwrap_or_else(PoisonError::into_inner);

        trees.retain(|stored| stored.id != id);
        trees.push_back(StoredTree {
            id: id.clone(),
            tree,
        });
        while trees.len() > KEPT_TREES {
            trees.pop_front();
        }
        id
    }

    pub fn get(&self, id: &str) -> Option<Value> {
        self.newest_last
            .lock()
            .unwrap_or_else(PoisonError::into_inner)
            .iter()
            .find(|stored| stored.id == id)
            .map(|stored| stored.tree.clone())
    }
}

fn id_of(tree: &Value) -> String {
    let digest: String = Sha256::digest(tree.to_string().as_bytes())
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect();

    format!("{ID_PREFIX}{}", &digest[..ID_HEX_LENGTH])
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn tree(number: usize) -> Value {
        json!({ "roots": [{ "id": format!("n{number}") }] })
    }

    #[test]
    fn returns_a_stored_tree_by_its_id() {
        let store = TreeStore::default();

        let id = store.add(tree(1));

        assert!(id.starts_with(ID_PREFIX));
        assert_eq!(store.get(&id), Some(tree(1)));
    }

    #[test]
    fn has_nothing_for_an_unknown_id() {
        let store = TreeStore::default();
        store.add(tree(1));

        assert_eq!(store.get("tree-0000000000000000"), None);
    }

    #[test]
    fn gives_the_same_tree_the_same_id() {
        let store = TreeStore::default();

        assert_eq!(store.add(tree(1)), store.add(tree(1)));
    }

    #[test]
    fn forgets_the_oldest_trees() {
        let store = TreeStore::default();
        let ids: Vec<String> = (0..=KEPT_TREES)
            .map(|number| store.add(tree(number)))
            .collect();

        assert_eq!(store.get(&ids[0]), None);
        assert_eq!(store.get(&ids[1]), Some(tree(1)));
        assert_eq!(store.get(&ids[KEPT_TREES]), Some(tree(KEPT_TREES)));
    }

    #[test]
    fn keeps_a_tree_that_was_extracted_again() {
        let store = TreeStore::default();
        let first = store.add(tree(0));
        for number in 1..KEPT_TREES {
            store.add(tree(number));
        }

        store.add(tree(0));
        store.add(tree(KEPT_TREES));

        assert_eq!(store.get(&first), Some(tree(0)));
    }
}
