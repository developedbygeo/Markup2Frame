use serde_json::{json, Value};
use sha2::{Digest, Sha256};

const ASSET_ID_PREFIX: &str = "sha256:";
const ETAG_HEX_LENGTH: usize = 32;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PublishedTree {
    pub etag: String,
    pub body: String,
}

impl PublishedTree {
    pub fn new(mut tree: Value, port: u16) -> Self {
        add_asset_urls(&mut tree, port);
        let body = tree.to_string();

        Self {
            etag: etag_of(&body),
            body,
        }
    }
}

fn add_asset_urls(tree: &mut Value, port: u16) {
    let Some(assets) = tree.get_mut("assets").and_then(Value::as_object_mut) else {
        return;
    };

    for (asset_id, asset) in assets {
        let digest = asset_id.strip_prefix(ASSET_ID_PREFIX).unwrap_or(asset_id);
        asset["url"] = json!(format!("http://localhost:{port}/assets/{digest}"));
    }
}

fn etag_of(body: &str) -> String {
    let digest: String = Sha256::digest(body.as_bytes())
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect();

    format!("\"{}\"", &digest[..ETAG_HEX_LENGTH])
}

#[cfg(test)]
mod tests {
    use super::*;

    fn tree() -> Value {
        json!({
            "version": "0.1.0",
            "assets": { "sha256:abc123": { "mime": "image/png", "width": 4, "height": 2 } },
        })
    }

    #[test]
    fn tells_the_plugin_where_to_fetch_each_asset() {
        let published = PublishedTree::new(tree(), 48124);

        let body: Value = serde_json::from_str(&published.body).expect("json");

        assert_eq!(
            body["assets"]["sha256:abc123"]["url"],
            "http://localhost:48124/assets/abc123"
        );
    }

    #[test]
    fn gives_the_same_tree_the_same_etag() {
        assert_eq!(
            PublishedTree::new(tree(), 48123).etag,
            PublishedTree::new(tree(), 48123).etag
        );
    }

    #[test]
    fn gives_a_changed_tree_another_etag() {
        let mut changed = tree();
        changed["version"] = json!("0.2.0");

        assert_ne!(
            PublishedTree::new(tree(), 48123).etag,
            PublishedTree::new(changed, 48123).etag
        );
    }

    #[test]
    fn quotes_the_etag_as_http_requires() {
        let etag = PublishedTree::new(tree(), 48123).etag;

        assert!(etag.starts_with('"') && etag.ends_with('"'));
        assert_eq!(etag.len(), ETAG_HEX_LENGTH + 2);
    }
}
