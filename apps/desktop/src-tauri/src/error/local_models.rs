use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum LocalModelsCode {
    EndpointNotLocal,
    NotRunning,
    InvalidResponse,
}

pub fn local_models_message(code: LocalModelsCode, endpoint: &str) -> String {
    match code {
        LocalModelsCode::EndpointNotLocal => format!(
            "\"{endpoint}\" is not an address on this computer. Use an address such as http://localhost:1234."
        ),
        LocalModelsCode::NotRunning => format!(
            "LM Studio is not answering at {endpoint}. Start its server in LM Studio (Developer tab), or run \"lms server start\", then try again."
        ),
        LocalModelsCode::InvalidResponse => format!(
            "The server at {endpoint} did not return a list of models. Check that it is LM Studio or another OpenAI-compatible server."
        ),
    }
}
