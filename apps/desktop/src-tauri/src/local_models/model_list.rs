use serde::{Deserialize, Serialize};

const EMBEDDINGS_TYPE: &str = "embeddings";
const LOADED_STATE: &str = "loaded";

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalModel {
    pub id: String,
    pub is_loaded: bool,
    pub loaded_context_length: Option<u32>,
    pub max_context_length: Option<u32>,
}

#[derive(Deserialize)]
struct ModelList {
    data: Vec<ListedModel>,
}

#[derive(Deserialize)]
struct ListedModel {
    id: String,
    #[serde(rename = "type")]
    kind: Option<String>,
    state: Option<String>,
    loaded_context_length: Option<u32>,
    max_context_length: Option<u32>,
}

pub fn parse_model_list(json: &str) -> Option<Vec<LocalModel>> {
    let list: ModelList = serde_json::from_str(json).ok()?;

    Some(
        list.data
            .into_iter()
            .filter(|model| !is_embedding_model(model))
            .map(|model| LocalModel {
                is_loaded: model.state.as_deref() == Some(LOADED_STATE),
                id: model.id,
                loaded_context_length: model.loaded_context_length,
                max_context_length: model.max_context_length,
            })
            .collect(),
    )
}

fn is_embedding_model(model: &ListedModel) -> bool {
    match &model.kind {
        Some(kind) => kind == EMBEDDINGS_TYPE,
        None => model.id.to_ascii_lowercase().contains("embed"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const LM_STUDIO_LIST: &str = r#"{
        "data": [
            { "id": "google/gemma-4-e4b", "type": "vlm", "state": "not-loaded", "max_context_length": 131072 },
            { "id": "openai/gpt-oss-20b", "type": "llm", "state": "loaded", "max_context_length": 131072, "loaded_context_length": 8192 },
            { "id": "text-embedding-nomic-embed-text-v1.5", "type": "embeddings", "state": "not-loaded", "max_context_length": 2048 }
        ],
        "object": "list"
    }"#;

    const OPENAI_STYLE_LIST: &str = r#"{
        "data": [
            { "id": "google/gemma-4-e4b", "object": "model", "owned_by": "organization_owner" },
            { "id": "text-embedding-nomic-embed-text-v1.5", "object": "model", "owned_by": "organization_owner" }
        ],
        "object": "list"
    }"#;

    #[test]
    fn lists_chat_models_with_their_state_and_context() {
        let models = parse_model_list(LM_STUDIO_LIST).expect("a list");

        assert_eq!(
            models,
            [
                LocalModel {
                    id: "google/gemma-4-e4b".to_string(),
                    is_loaded: false,
                    loaded_context_length: None,
                    max_context_length: Some(131_072),
                },
                LocalModel {
                    id: "openai/gpt-oss-20b".to_string(),
                    is_loaded: true,
                    loaded_context_length: Some(8192),
                    max_context_length: Some(131_072),
                },
            ]
        );
    }

    #[test]
    fn leaves_out_embedding_models_even_when_the_list_has_no_types() {
        let models = parse_model_list(OPENAI_STYLE_LIST).expect("a list");

        let ids: Vec<&str> = models.iter().map(|model| model.id.as_str()).collect();
        assert_eq!(ids, ["google/gemma-4-e4b"]);
    }

    #[test]
    fn accepts_an_empty_list() {
        assert_eq!(parse_model_list(r#"{ "data": [] }"#), Some(Vec::new()));
    }

    #[test]
    fn rejects_a_response_that_is_not_a_model_list() {
        for response in ["", "<html>Not found</html>", "{}", r#"{ "data": "none" }"#] {
            assert_eq!(parse_model_list(response), None, "{response}");
        }
    }
}
