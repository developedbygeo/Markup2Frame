use std::collections::HashMap;

use serde_json::Value;

use super::suggest::clean_name;

pub fn rename_layers(tree: &mut Value, names_by_id: &HashMap<String, String>) -> usize {
    let Some(roots) = tree["roots"].as_array_mut() else {
        return 0;
    };
    roots
        .iter_mut()
        .map(|root| rename_below(root, names_by_id))
        .sum()
}

fn rename_below(node: &mut Value, names_by_id: &HashMap<String, String>) -> usize {
    let new_name = node["id"]
        .as_str()
        .and_then(|id| names_by_id.get(id))
        .and_then(|name| clean_name(name));
    let mut renamed = 0;
    if let Some(new_name) = new_name {
        node["name"] = Value::String(new_name);
        renamed = 1;
    }

    if let Some(children) = node["children"].as_array_mut() {
        for child in children {
            renamed += rename_below(child, names_by_id);
        }
    }
    renamed
}

#[cfg(test)]
mod tests {
    use super::super::summary::testing::{frame, text, tree_with};
    use super::*;

    fn names(pairs: &[(&str, &str)]) -> HashMap<String, String> {
        pairs
            .iter()
            .map(|(id, name)| (id.to_string(), name.to_string()))
            .collect()
    }

    #[test]
    fn renames_the_layers_that_have_a_new_name() {
        let mut tree = tree_with(vec![frame(
            "card",
            "div.css-1x2y",
            vec![frame("row", "div", vec![text("title", "Pro")])],
        )]);

        let renamed = rename_layers(&mut tree, &names(&[("card", "Pricing card")]));

        let card = &tree["roots"][0]["children"][0];
        assert_eq!(renamed, 1);
        assert_eq!(card["name"], "Pricing card");
        assert_eq!(card["children"][0]["name"], "div");
    }

    #[test]
    fn renames_nested_layers() {
        let mut tree = tree_with(vec![frame("list", "ul", vec![frame("item", "li", vec![])])]);

        rename_layers(&mut tree, &names(&[("item", "Menu item")]));

        assert_eq!(
            tree["roots"][0]["children"][0]["children"][0]["name"],
            "Menu item"
        );
    }

    #[test]
    fn keeps_the_old_name_when_the_new_one_is_blank() {
        let mut tree = tree_with(vec![frame("card", "div", vec![])]);

        let renamed = rename_layers(&mut tree, &names(&[("card", "  ")]));

        assert_eq!(renamed, 0);
        assert_eq!(tree["roots"][0]["children"][0]["name"], "div");
    }

    #[test]
    fn changes_nothing_for_ids_that_are_not_in_the_tree() {
        let mut tree = tree_with(vec![frame("card", "div", vec![])]);
        let untouched = tree.clone();

        let renamed = rename_layers(&mut tree, &names(&[("missing", "Card")]));

        assert_eq!(renamed, 0);
        assert_eq!(tree, untouched);
    }
}
