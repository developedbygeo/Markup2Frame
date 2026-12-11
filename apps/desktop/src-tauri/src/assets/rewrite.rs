use std::collections::BTreeMap;

use serde_json::{json, Map, Value};

use super::cache::StoredAsset;
use super::skip::SkipReason;

const SKIPPED_WARNING_CODE: &str = "ASSET_SKIPPED";
const PLACEHOLDER_GRAY: f64 = 0.85;

pub struct ImageResolution {
    pub pending_id: String,
    pub url: String,
    pub outcome: Result<StoredAsset, SkipReason>,
}

#[derive(Default)]
struct Rewrite {
    used_assets: BTreeMap<String, Value>,
    warnings: Vec<Value>,
}

pub fn apply_resolutions(tree: &mut Value, resolutions: &[ImageResolution]) {
    let mut rewrite = Rewrite::default();

    for root in child_nodes(tree, "roots") {
        rewrite_node(root, resolutions, &mut rewrite);
    }

    tree["assets"] = Value::Object(rewrite.used_assets.into_iter().collect::<Map<_, _>>());
    if let Some(warnings) = tree.get_mut("warnings").and_then(Value::as_array_mut) {
        warnings.extend(rewrite.warnings);
    }
}

fn rewrite_node(node: &mut Value, resolutions: &[ImageResolution], rewrite: &mut Rewrite) {
    let node_id = node["id"].as_str().unwrap_or_default().to_string();

    for paints_location in ["/fills", "/strokes/paints"] {
        if let Some(paints) = node.pointer_mut(paints_location) {
            rewrite_paints(paints, &node_id, resolutions, rewrite);
        }
    }
    for child in child_nodes(node, "children") {
        rewrite_node(child, resolutions, rewrite);
    }
}

fn child_nodes<'a>(parent: &'a mut Value, key: &str) -> impl Iterator<Item = &'a mut Value> {
    parent
        .get_mut(key)
        .and_then(Value::as_array_mut)
        .into_iter()
        .flatten()
}

fn rewrite_paints(
    paints: &mut Value,
    node_id: &str,
    resolutions: &[ImageResolution],
    rewrite: &mut Rewrite,
) {
    let Some(paints) = paints.as_array_mut() else {
        return;
    };

    for paint in paints.iter_mut().filter(|paint| paint["type"] == "IMAGE") {
        let pending_id = paint["assetId"].as_str().unwrap_or_default().to_string();
        let resolution = resolutions
            .iter()
            .find(|resolution| resolution.pending_id == pending_id);

        match resolution.map(|resolution| &resolution.outcome) {
            Some(Ok(asset)) => {
                paint["assetId"] = json!(asset.id);
                rewrite
                    .used_assets
                    .insert(asset.id.clone(), asset_record(asset));
            }
            Some(Err(reason)) => {
                let url = resolution.map_or("", |resolution| resolution.url.as_str());
                rewrite
                    .warnings
                    .push(skipped_warning(url, *reason, node_id));
                *paint = placeholder_paint();
            }
            None => {
                rewrite
                    .warnings
                    .push(skipped_warning(&pending_id, SkipReason::NotListed, node_id));
                *paint = placeholder_paint();
            }
        }
    }
}

fn asset_record(asset: &StoredAsset) -> Value {
    json!({ "mime": asset.mime, "width": asset.width, "height": asset.height })
}

fn skipped_warning(image: &str, reason: SkipReason, node_id: &str) -> Value {
    json!({
        "code": SKIPPED_WARNING_CODE,
        "message": format!("The image {} was left out because {}.", shortened(image), reason.explanation()),
        "nodeId": node_id,
    })
}

fn shortened(image: &str) -> String {
    const MAX_LENGTH: usize = 80;
    if image.chars().count() <= MAX_LENGTH {
        return format!("\"{image}\"");
    }
    let start: String = image.chars().take(MAX_LENGTH).collect();
    format!("\"{start}…\"")
}

fn placeholder_paint() -> Value {
    json!({
        "type": "SOLID",
        "color": { "r": PLACEHOLDER_GRAY, "g": PLACEHOLDER_GRAY, "b": PLACEHOLDER_GRAY, "a": 1 },
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    const STORED_ID: &str = "sha256:aaaa";

    fn stored(pending_id: &str) -> ImageResolution {
        ImageResolution {
            pending_id: pending_id.to_string(),
            url: "http://m2f.localhost/photo.png".to_string(),
            outcome: Ok(StoredAsset {
                id: STORED_ID.to_string(),
                mime: "image/png",
                width: 40,
                height: 30,
            }),
        }
    }

    fn skipped(pending_id: &str, reason: SkipReason) -> ImageResolution {
        ImageResolution {
            pending_id: pending_id.to_string(),
            url: "https://example.com/photo.png".to_string(),
            outcome: Err(reason),
        }
    }

    fn image_paint(pending_id: &str) -> Value {
        json!({ "type": "IMAGE", "assetId": pending_id, "scaleMode": "FILL" })
    }

    fn tree_with(children: Value) -> Value {
        json!({
            "roots": [{ "id": "n1", "fills": [], "children": children }],
            "assets": {},
            "warnings": [],
        })
    }

    #[test]
    fn swaps_the_pending_id_for_the_stored_one_and_records_the_asset() {
        let mut tree = tree_with(json!([{ "id": "n2", "fills": [image_paint("pending:1")] }]));

        apply_resolutions(&mut tree, &[stored("pending:1")]);

        assert_eq!(
            tree["roots"][0]["children"][0]["fills"][0],
            json!({ "type": "IMAGE", "assetId": STORED_ID, "scaleMode": "FILL" })
        );
        assert_eq!(
            tree["assets"],
            json!({ STORED_ID: { "mime": "image/png", "width": 40, "height": 30 } })
        );
        assert_eq!(tree["warnings"], json!([]));
    }

    #[test]
    fn rewrites_images_in_nested_nodes_and_in_strokes() {
        let mut tree = tree_with(json!([{
            "id": "n2",
            "fills": [],
            "strokes": { "paints": [image_paint("pending:1")] },
            "children": [{ "id": "n3", "fills": [image_paint("pending:1")] }],
        }]));

        apply_resolutions(&mut tree, &[stored("pending:1")]);

        let node = &tree["roots"][0]["children"][0];
        assert_eq!(node["strokes"]["paints"][0]["assetId"], STORED_ID);
        assert_eq!(node["children"][0]["fills"][0]["assetId"], STORED_ID);
    }

    #[test]
    fn replaces_a_skipped_image_with_gray_and_says_why() {
        let mut tree = tree_with(json!([{ "id": "n2", "fills": [image_paint("pending:1")] }]));

        apply_resolutions(
            &mut tree,
            &[skipped("pending:1", SkipReason::RemoteNotAllowed)],
        );

        assert_eq!(tree["roots"][0]["children"][0]["fills"][0]["type"], "SOLID");
        assert_eq!(tree["assets"], json!({}));
        assert_eq!(tree["warnings"][0]["code"], "ASSET_SKIPPED");
        assert_eq!(tree["warnings"][0]["nodeId"], "n2");
        let message = tree["warnings"][0]["message"].as_str().expect("message");
        assert!(message.contains("https://example.com/photo.png"));
        assert!(message.contains("does not download remote images"));
    }

    #[test]
    fn treats_an_image_the_page_never_listed_as_skipped() {
        let mut tree = tree_with(json!([{ "id": "n2", "fills": [image_paint("pending:9")] }]));

        apply_resolutions(&mut tree, &[]);

        assert_eq!(tree["roots"][0]["children"][0]["fills"][0]["type"], "SOLID");
        assert_eq!(tree["warnings"].as_array().map(Vec::len), Some(1));
    }

    #[test]
    fn keeps_other_paints_and_existing_warnings() {
        let solid = json!({ "type": "SOLID", "color": { "r": 1, "g": 1, "b": 1, "a": 1 } });
        let mut tree =
            tree_with(json!([{ "id": "n2", "fills": [solid, image_paint("pending:1")] }]));
        tree["warnings"] = json!([{ "code": "UNSUPPORTED_CSS", "message": "transform" }]);

        apply_resolutions(&mut tree, &[skipped("pending:1", SkipReason::NotFound)]);

        assert_eq!(tree["roots"][0]["children"][0]["fills"][0], solid);
        assert_eq!(tree["warnings"][0]["code"], "UNSUPPORTED_CSS");
        assert_eq!(tree["warnings"][1]["code"], "ASSET_SKIPPED");
    }

    #[test]
    fn adds_nothing_to_nodes_without_fills_strokes_or_children() {
        let text_node = json!({ "id": "n2", "type": "TEXT", "characters": "Hello" });
        let mut tree = tree_with(json!([text_node]));

        apply_resolutions(&mut tree, &[]);

        assert_eq!(tree["roots"][0]["children"][0], text_node);
        assert_eq!(tree["roots"][0].get("strokes"), None);
    }

    #[test]
    fn shortens_a_long_data_url_in_the_warning() {
        let long_url = format!("data:image/png;base64,{}", "A".repeat(500));

        let warning = skipped_warning(&long_url, SkipReason::Unreadable, "n2");

        let message = warning["message"].as_str().expect("message");
        assert!(message.len() < 200);
        assert!(message.contains('…'));
    }
}
