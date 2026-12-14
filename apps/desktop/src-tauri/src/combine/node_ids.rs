use serde_json::Value;

pub fn prefix_node_ids(tree: &mut Value, prefix: &str) {
    for root in items_mut(tree, "roots") {
        prefix_node(root, prefix);
    }
    for warning in items_mut(tree, "warnings") {
        prefix_text(warning, "nodeId", prefix);
    }
}

fn prefix_node(node: &mut Value, prefix: &str) {
    prefix_text(node, "id", prefix);
    for child in items_mut(node, "children") {
        prefix_node(child, prefix);
    }
}

fn prefix_text(holder: &mut Value, key: &str, prefix: &str) {
    if let Some(Value::String(text)) = holder.get_mut(key) {
        text.insert_str(0, prefix);
    }
}

fn items_mut<'holder>(
    holder: &'holder mut Value,
    key: &str,
) -> impl Iterator<Item = &'holder mut Value> {
    holder
        .get_mut(key)
        .and_then(Value::as_array_mut)
        .into_iter()
        .flatten()
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn prefixes_every_node_and_the_warnings_that_point_at_them() {
        let mut tree = json!({
            "roots": [{ "id": "n1", "children": [{ "id": "n2", "children": [{ "id": "n3" }] }] }],
            "warnings": [
                { "code": "UNSUPPORTED_CSS", "nodeId": "n3" },
                { "code": "TIMEOUT_PARTIAL" },
            ],
        });

        prefix_node_ids(&mut tree, "w390-");

        assert_eq!(
            tree,
            json!({
                "roots": [{
                    "id": "w390-n1",
                    "children": [{ "id": "w390-n2", "children": [{ "id": "w390-n3" }] }],
                }],
                "warnings": [
                    { "code": "UNSUPPORTED_CSS", "nodeId": "w390-n3" },
                    { "code": "TIMEOUT_PARTIAL" },
                ],
            })
        );
    }
}
