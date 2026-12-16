use serde::Serialize;
use serde_json::Value;

const FRAME: &str = "FRAME";
const TEXT: &str = "TEXT";
const TEXT_SNIPPETS_PER_LAYER: usize = 3;
const TEXT_SNIPPET_LENGTH: usize = 40;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct LayerSummary {
    pub id: String,
    pub name: String,
    pub children: usize,
    pub text: Vec<String>,
}

pub fn summarise_layers(tree: &Value) -> Vec<LayerSummary> {
    let mut summaries = Vec::new();
    for root in children_in(tree, "roots") {
        for child in children_in(root, "children") {
            collect_summaries(child, &mut summaries);
        }
    }
    summaries
}

pub fn single_line(text: &str) -> String {
    text.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn collect_summaries(node: &Value, summaries: &mut Vec<LayerSummary>) {
    if node["type"] != FRAME {
        return;
    }
    if let (Some(id), Some(name)) = (node["id"].as_str(), node["name"].as_str()) {
        let mut text = Vec::new();
        collect_text_snippets(node, &mut text);
        let children = children_in(node, "children").len();
        if children > 0 || !text.is_empty() {
            summaries.push(LayerSummary {
                id: id.to_string(),
                name: name.to_string(),
                children,
                text,
            });
        }
    }
    for child in children_in(node, "children") {
        collect_summaries(child, summaries);
    }
}

fn collect_text_snippets(node: &Value, snippets: &mut Vec<String>) {
    if snippets.len() == TEXT_SNIPPETS_PER_LAYER {
        return;
    }
    if node["type"] == TEXT {
        let snippet: String = single_line(node["characters"].as_str().unwrap_or_default())
            .chars()
            .take(TEXT_SNIPPET_LENGTH)
            .collect();
        if !snippet.is_empty() {
            snippets.push(snippet);
        }
    }
    for child in children_in(node, "children") {
        collect_text_snippets(child, snippets);
    }
}

fn children_in<'a>(node: &'a Value, field: &str) -> &'a [Value] {
    node[field].as_array().map_or(&[], Vec::as_slice)
}

#[cfg(test)]
pub mod testing {
    use serde_json::{json, Value};

    pub fn text(id: &str, characters: &str) -> Value {
        json!({ "id": id, "type": "TEXT", "name": characters, "characters": characters })
    }

    pub fn frame(id: &str, name: &str, children: Vec<Value>) -> Value {
        json!({ "id": id, "type": "FRAME", "name": name, "children": children })
    }

    pub fn tree_with(layers: Vec<Value>) -> Value {
        json!({ "roots": [frame("root", "Desktop – 1440", layers)] })
    }
}

#[cfg(test)]
mod tests {
    use super::testing::{frame, text, tree_with};
    use super::*;
    use serde_json::json;

    #[test]
    fn summarises_a_frame_with_the_text_inside_it() {
        let tree = tree_with(vec![frame(
            "card",
            "div.css-1x2y",
            vec![text("title", "Pro"), text("price", "$20 /\n month")],
        )]);

        assert_eq!(
            summarise_layers(&tree),
            [LayerSummary {
                id: "card".to_string(),
                name: "div.css-1x2y".to_string(),
                children: 2,
                text: vec!["Pro".to_string(), "$20 / month".to_string()],
            }]
        );
    }

    #[test]
    fn summarises_nested_frames_parent_first() {
        let tree = tree_with(vec![frame(
            "list",
            "ul",
            vec![frame("item", "li", vec![text("label", "Home")])],
        )]);

        let ids: Vec<String> = summarise_layers(&tree)
            .into_iter()
            .map(|summary| summary.id)
            .collect();

        assert_eq!(ids, ["list", "item"]);
    }

    #[test]
    fn leaves_out_the_viewport_frames_and_layers_that_are_not_frames() {
        let tree = tree_with(vec![
            text("title", "Plans"),
            json!({ "id": "line", "type": "RECT", "name": "hr" }),
        ]);

        assert_eq!(summarise_layers(&tree), []);
    }

    #[test]
    fn leaves_out_empty_frames_such_as_icons_and_decorations() {
        let tree = tree_with(vec![frame(
            "button",
            "a.btn",
            vec![frame("icon", "i", vec![]), text("label", "Buy")],
        )]);

        let ids: Vec<String> = summarise_layers(&tree)
            .into_iter()
            .map(|summary| summary.id)
            .collect();

        assert_eq!(ids, ["button"]);
    }

    #[test]
    fn keeps_only_a_few_short_snippets_of_text() {
        let long_text = "word ".repeat(30);
        let tree = tree_with(vec![frame(
            "article",
            "article",
            vec![
                text("a", &long_text),
                text("b", "two"),
                text("c", "three"),
                text("d", "four"),
            ],
        )]);

        let summary = &summarise_layers(&tree)[0];

        assert_eq!(summary.text.len(), TEXT_SNIPPETS_PER_LAYER);
        assert_eq!(summary.text[0].chars().count(), TEXT_SNIPPET_LENGTH);
    }

    #[test]
    fn serialises_to_one_compact_line() {
        let summary = LayerSummary {
            id: "card".to_string(),
            name: "div".to_string(),
            children: 1,
            text: vec!["Pro".to_string()],
        };

        assert_eq!(
            serde_json::to_string(&summary).ok(),
            Some(r#"{"id":"card","name":"div","children":1,"text":["Pro"]}"#.to_string())
        );
    }
}
