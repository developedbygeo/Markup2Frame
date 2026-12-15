use std::path::Path;

use serde_json::Value;

pub fn name_workspace(tree: &mut Value, workspace_root: &Path) {
    let Some(folder_name) = workspace_root.file_name().and_then(|name| name.to_str()) else {
        return;
    };
    if let Some(Value::Object(source)) = tree.get_mut("source") {
        source.insert(
            "workspace".to_string(),
            Value::String(folder_name.to_string()),
        );
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn records_the_folder_name_of_the_workspace() {
        let mut tree = json!({ "source": { "kind": "html" } });

        name_workspace(&mut tree, Path::new("/home/me/Markup2Frame/landing"));

        assert_eq!(
            tree["source"],
            json!({ "kind": "html", "workspace": "landing" })
        );
    }

    #[test]
    fn leaves_a_tree_without_a_source_alone() {
        let mut tree = json!({ "roots": [] });

        name_workspace(&mut tree, Path::new("/home/me/landing"));

        assert_eq!(tree, json!({ "roots": [] }));
    }
}
