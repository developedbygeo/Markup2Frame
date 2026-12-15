use serde_json::Value;

use super::naming::viewport_name;
use super::node_ids::prefix_node_ids;
use crate::error::{AppError, AppResult, RenderCode};

pub struct ViewportTree {
    pub width: u32,
    pub tree: Value,
}

pub fn combine_viewport_trees(trees: Vec<ViewportTree>) -> AppResult<Value> {
    let is_only_viewport = trees.len() == 1;
    let mut trees = trees.into_iter();
    let first = trees
        .next()
        .ok_or_else(|| AppError::render(RenderCode::NoViewport, 0))?;
    if is_only_viewport {
        return Ok(first.tree);
    }

    let mut combined = labelled_by_viewport(first);
    for next in trees {
        absorb(&mut combined, labelled_by_viewport(next));
    }
    Ok(combined)
}

fn labelled_by_viewport(viewport_tree: ViewportTree) -> Value {
    let ViewportTree { width, mut tree } = viewport_tree;
    prefix_node_ids(&mut tree, &format!("w{width}-"));

    let name = viewport_name(width);
    for root in list_mut(&mut tree, "roots").into_iter().flatten() {
        if let Some(root_name) = root.get_mut("name") {
            *root_name = Value::String(name.clone());
        }
    }
    tree
}

fn absorb(combined: &mut Value, mut other: Value) {
    append_list(combined, &mut other, "roots");
    append_list(combined, &mut other, "warnings");
    add_assets(combined, &mut other);
    add_fonts(combined, &mut other);
    add_variables(combined, &mut other);
}

fn append_list(combined: &mut Value, other: &mut Value, key: &str) {
    let mut added = take_list(other, key);
    if let Some(existing) = list_mut(combined, key) {
        existing.append(&mut added);
    }
}

fn add_assets(combined: &mut Value, other: &mut Value) {
    let Some(Value::Object(added)) = other.get_mut("assets").map(Value::take) else {
        return;
    };
    if let Some(Value::Object(existing)) = combined.get_mut("assets") {
        existing.extend(added);
    }
}

fn add_fonts(combined: &mut Value, other: &mut Value) {
    let added = take_list(other, "fonts");
    let Some(existing) = list_mut(combined, "fonts") else {
        return;
    };

    for font in added {
        match existing.iter_mut().find(|known| is_same_font(known, &font)) {
            Some(known) => add_uses(known, uses_of(&font)),
            None => existing.push(font),
        }
    }
}

fn add_variables(combined: &mut Value, other: &mut Value) {
    let added = take_list(other, "variables");
    if added.is_empty() {
        return;
    }
    if list_mut(combined, "variables").is_none() {
        if let Some(tree) = combined.as_object_mut() {
            tree.insert("variables".to_string(), Value::Array(Vec::new()));
        }
    }
    let Some(existing) = list_mut(combined, "variables") else {
        return;
    };

    for variable in added {
        let is_known = existing
            .iter()
            .any(|known| known.get("name") == variable.get("name"));
        if !is_known {
            existing.push(variable);
        }
    }
}

fn is_same_font(left: &Value, right: &Value) -> bool {
    left.get("family") == right.get("family") && left.get("style") == right.get("style")
}

fn uses_of(font: &Value) -> u64 {
    font.get("usedBy").and_then(Value::as_u64).unwrap_or(0)
}

fn add_uses(font: &mut Value, added_uses: u64) {
    let total = uses_of(font) + added_uses;
    if let Some(used_by) = font.get_mut("usedBy") {
        *used_by = Value::from(total);
    }
}

fn take_list(holder: &mut Value, key: &str) -> Vec<Value> {
    match holder.get_mut(key).map(Value::take) {
        Some(Value::Array(items)) => items,
        _ => Vec::new(),
    }
}

fn list_mut<'holder>(holder: &'holder mut Value, key: &str) -> Option<&'holder mut Vec<Value>> {
    holder.get_mut(key).and_then(Value::as_array_mut)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    const LOGO: &str = "sha256:logo";
    const PHOTO: &str = "sha256:photo";

    fn tree(asset_id: &str, font_uses: u64) -> Value {
        json!({
            "version": "0.1.0",
            "source": { "kind": "html", "capturedAt": "2026-12-14T10:00:00Z" },
            "roots": [{ "id": "n1", "name": "Pricing", "children": [{ "id": "n2", "name": "div" }] }],
            "assets": { asset_id: { "mime": "image/png", "width": 10, "height": 10 } },
            "fonts": [{ "family": "Arial", "style": "Regular", "weight": 400, "usedBy": font_uses }],
            "warnings": [{ "code": "UNSUPPORTED_CSS", "message": "transform", "nodeId": "n2" }],
        })
    }

    fn viewport_tree(width: u32, tree: Value) -> ViewportTree {
        ViewportTree { width, tree }
    }

    #[test]
    fn leaves_a_single_viewport_untouched() {
        let only = tree(LOGO, 3);

        let combined = combine_viewport_trees(vec![viewport_tree(1440, only.clone())]);

        assert_eq!(combined, Ok(only));
    }

    #[test]
    fn has_nothing_to_combine_without_a_viewport() {
        assert_eq!(
            combine_viewport_trees(Vec::new()),
            Err(AppError::render(RenderCode::NoViewport, 0))
        );
    }

    #[test]
    fn puts_one_named_root_per_viewport_in_the_order_given() {
        let combined = combine_viewport_trees(vec![
            viewport_tree(1440, tree(LOGO, 3)),
            viewport_tree(390, tree(PHOTO, 2)),
        ])
        .expect("combined");

        assert_eq!(
            combined["roots"],
            json!([
                { "id": "w1440-n1", "name": "Desktop – 1440", "children": [{ "id": "w1440-n2", "name": "div" }] },
                { "id": "w390-n1", "name": "Mobile – 390", "children": [{ "id": "w390-n2", "name": "div" }] },
            ])
        );
    }

    #[test]
    fn keeps_every_warning_pointing_at_its_own_viewport() {
        let combined = combine_viewport_trees(vec![
            viewport_tree(1440, tree(LOGO, 3)),
            viewport_tree(390, tree(PHOTO, 2)),
        ])
        .expect("combined");

        let warned_nodes: Vec<&Value> = combined["warnings"]
            .as_array()
            .expect("warnings")
            .iter()
            .map(|warning| &warning["nodeId"])
            .collect();
        assert_eq!(warned_nodes, [&json!("w1440-n2"), &json!("w390-n2")]);
    }

    #[test]
    fn shares_assets_and_adds_up_font_uses() {
        let mut mobile = tree(PHOTO, 2);
        mobile["fonts"] = json!([
            { "family": "Arial", "style": "Regular", "weight": 400, "usedBy": 2 },
            { "family": "Arial", "style": "Bold", "weight": 700, "usedBy": 1 },
        ]);

        let combined = combine_viewport_trees(vec![
            viewport_tree(1440, tree(LOGO, 3)),
            viewport_tree(390, mobile),
        ])
        .expect("combined");

        let assets = combined["assets"].as_object().expect("assets");
        assert!(assets.contains_key(LOGO) && assets.contains_key(PHOTO));
        assert_eq!(
            combined["fonts"],
            json!([
                { "family": "Arial", "style": "Regular", "weight": 400, "usedBy": 5 },
                { "family": "Arial", "style": "Bold", "weight": 700, "usedBy": 1 },
            ])
        );
    }

    #[test]
    fn keeps_each_variable_once_and_prefers_the_first_viewport() {
        let mut wide = tree(LOGO, 3);
        wide["variables"] = json!([{ "name": "--gap", "type": "NUMBER", "value": 24 }]);
        let mut narrow = tree(PHOTO, 2);
        narrow["variables"] = json!([
            { "name": "--gap", "type": "NUMBER", "value": 12 },
            { "name": "--radius", "type": "NUMBER", "value": 8 },
        ]);

        let combined =
            combine_viewport_trees(vec![viewport_tree(1440, wide), viewport_tree(390, narrow)])
                .expect("combined");

        assert_eq!(
            combined["variables"],
            json!([
                { "name": "--gap", "type": "NUMBER", "value": 24 },
                { "name": "--radius", "type": "NUMBER", "value": 8 },
            ])
        );
    }

    #[test]
    fn takes_the_variables_of_a_later_viewport_when_the_first_has_none() {
        let mut narrow = tree(PHOTO, 2);
        narrow["variables"] = json!([{ "name": "--radius", "type": "NUMBER", "value": 8 }]);

        let combined = combine_viewport_trees(vec![
            viewport_tree(1440, tree(LOGO, 3)),
            viewport_tree(390, narrow),
        ])
        .expect("combined");

        assert_eq!(
            combined["variables"],
            json!([{ "name": "--radius", "type": "NUMBER", "value": 8 }])
        );
    }
}
