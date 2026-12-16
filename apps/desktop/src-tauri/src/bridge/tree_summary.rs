use serde::Serialize;
use serde_json::Value;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TreeStats {
    pub root_count: usize,
    pub node_count: usize,
    pub warning_count: usize,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExtractedTree {
    pub tree_id: String,
    pub stats: TreeStats,
    pub warnings: Vec<Value>,
}

pub fn summarise_tree(tree_id: String, tree: &Value) -> ExtractedTree {
    let roots = list_in(tree, "roots");
    let warnings = list_in(tree, "warnings");

    ExtractedTree {
        tree_id,
        stats: TreeStats {
            root_count: roots.len(),
            node_count: roots.iter().map(count_nodes).sum(),
            warning_count: warnings.len(),
        },
        warnings: warnings.to_vec(),
    }
}

fn count_nodes(node: &Value) -> usize {
    1 + list_in(node, "children")
        .iter()
        .map(count_nodes)
        .sum::<usize>()
}

fn list_in<'a>(value: &'a Value, field: &str) -> &'a [Value] {
    value[field].as_array().map_or(&[], Vec::as_slice)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn counts_roots_nodes_and_warnings() {
        let warning = json!({ "code": "UNSUPPORTED_CSS", "message": "filter", "nodeId": "n2" });
        let tree = json!({
            "roots": [
                { "id": "n1", "children": [{ "id": "n2", "children": [{ "id": "n3" }] }] },
                { "id": "m1", "children": [] },
            ],
            "warnings": [warning],
        });

        let summary = summarise_tree("tree-1".to_string(), &tree);

        assert_eq!(
            summary,
            ExtractedTree {
                tree_id: "tree-1".to_string(),
                stats: TreeStats {
                    root_count: 2,
                    node_count: 4,
                    warning_count: 1,
                },
                warnings: vec![warning],
            }
        );
    }

    #[test]
    fn summarises_a_tree_without_roots_as_empty() {
        let summary = summarise_tree("tree-1".to_string(), &json!({}));

        assert_eq!(summary.stats.node_count, 0);
        assert!(summary.warnings.is_empty());
    }

    #[test]
    fn uses_the_field_names_the_mcp_server_reads() {
        let summary = summarise_tree("tree-1".to_string(), &json!({ "roots": [{ "id": "n1" }] }));

        assert_eq!(
            serde_json::to_value(summary).ok(),
            Some(json!({
                "treeId": "tree-1",
                "stats": { "rootCount": 1, "nodeCount": 1, "warningCount": 0 },
                "warnings": [],
            }))
        );
    }
}
