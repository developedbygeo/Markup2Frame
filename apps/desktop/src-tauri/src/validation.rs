use std::sync::LazyLock;

use jsonschema::Validator;
use serde_json::Value;

use crate::error::{AppError, AppResult, ExtractCode};

const DESIGN_TREE_SCHEMA: &str =
    include_str!("../../../../packages/schema/dist/design-tree.schema.json");
const MAX_REPORTED_PROBLEMS: usize = 5;
const MAX_PROBLEM_LENGTH: usize = 160;

static VALIDATOR: LazyLock<Validator> = LazyLock::new(|| {
    let schema: Value =
        serde_json::from_str(DESIGN_TREE_SCHEMA).expect("the bundled schema is valid JSON");
    jsonschema::validator_for(&schema).expect("the bundled schema is a valid JSON Schema")
});

pub fn validate_design_tree(tree: &Value) -> AppResult<()> {
    let problems: Vec<String> = VALIDATOR
        .iter_errors(tree)
        .take(MAX_REPORTED_PROBLEMS)
        .map(|error| describe_problem(&error.instance_path().to_string(), &error.to_string()))
        .collect();

    if problems.is_empty() {
        Ok(())
    } else {
        Err(AppError::extract(ExtractCode::InvalidTree, problems))
    }
}

fn describe_problem(location: &str, message: &str) -> String {
    let place = if location.is_empty() { "/" } else { location };
    let problem = format!("{place}: {message}");

    if problem.chars().count() <= MAX_PROBLEM_LENGTH {
        return problem;
    }
    let shortened: String = problem.chars().take(MAX_PROBLEM_LENGTH).collect();
    format!("{shortened}…")
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    const STORED_ASSET_ID: &str =
        "sha256:2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824";

    fn white() -> Value {
        json!({ "type": "SOLID", "color": { "r": 1, "g": 1, "b": 1, "a": 1 } })
    }

    fn image_node(asset_id: &str) -> Value {
        json!({
            "id": "n2",
            "type": "RECT",
            "name": "photo",
            "x": 0,
            "y": 0,
            "width": 40,
            "height": 30,
            "fills": [{ "type": "IMAGE", "assetId": asset_id, "scaleMode": "FILL" }],
        })
    }

    fn tree_with(children: Value) -> Value {
        json!({
            "version": "0.1.0",
            "source": { "kind": "html", "capturedAt": "2026-12-11T09:00:00Z" },
            "roots": [{
                "id": "n1",
                "type": "FRAME",
                "name": "Page",
                "x": 0,
                "y": 0,
                "width": 1440,
                "height": 900,
                "viewport": { "width": 1440, "height": 900, "dpr": 1 },
                "fills": [white()],
                "children": children,
            }],
            "assets": {},
            "fonts": [],
            "warnings": [],
        })
    }

    fn problems_of(tree: &Value) -> Vec<String> {
        match validate_design_tree(tree) {
            Err(AppError::Extract { problems, .. }) => problems,
            other => panic!("expected an invalid tree, got {other:?}"),
        }
    }

    #[test]
    fn accepts_a_tree_with_a_stored_image() {
        let tree = tree_with(json!([image_node(STORED_ASSET_ID)]));

        assert_eq!(validate_design_tree(&tree), Ok(()));
    }

    #[test]
    fn accepts_fields_it_does_not_know() {
        let mut tree = tree_with(json!([]));
        tree["addedInLaterVersion"] = json!(true);
        tree["roots"][0]["addedInLaterVersion"] = json!(true);

        assert_eq!(validate_design_tree(&tree), Ok(()));
    }

    #[test]
    fn rejects_an_image_that_was_never_resolved() {
        let tree = tree_with(json!([image_node("pending:1")]));

        let problems = problems_of(&tree);

        assert!(
            problems[0].starts_with("/roots/0/children/0"),
            "{problems:?}"
        );
    }

    #[test]
    fn points_at_the_field_with_the_wrong_type() {
        let mut tree = tree_with(json!([]));
        tree["roots"][0]["width"] = json!("wide");

        let problems = problems_of(&tree);

        assert_eq!(problems.len(), 1);
        assert!(problems[0].starts_with("/roots/0/width: "), "{problems:?}");
    }

    #[test]
    fn rejects_a_page_that_was_not_rendered_at_scale_one() {
        let mut tree = tree_with(json!([]));
        tree["roots"][0]["viewport"]["dpr"] = json!(2);

        assert!(problems_of(&tree)[0].starts_with("/roots/0/viewport/dpr: "));
    }

    #[test]
    fn reports_only_the_first_few_problems() {
        let broken_nodes: Vec<Value> = (0..20).map(|_| json!({ "type": "RECT" })).collect();
        let tree = tree_with(json!(broken_nodes));

        assert_eq!(problems_of(&tree).len(), MAX_REPORTED_PROBLEMS);
    }

    #[test]
    fn keeps_each_problem_short() {
        let long_location = "/roots/0/".repeat(40);

        let problem = describe_problem(&long_location, "is wrong");

        assert_eq!(problem.chars().count(), MAX_PROBLEM_LENGTH + 1);
        assert!(problem.ends_with('…'));
    }
}
