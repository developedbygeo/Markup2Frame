use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum LocalModelsCode {
    EndpointNotLocal,
    NotRunning,
    InvalidResponse,
    NoModelChosen,
    TimedOut,
    RequestRefused,
    InvalidReply,
    NothingToName,
    Cancelled,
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
        LocalModelsCode::NoModelChosen => {
            "No local model is chosen. Choose a default local model in the settings.".to_string()
        }
        LocalModelsCode::TimedOut => format!(
            "The model at {endpoint} did not answer within 5 minutes. Try again once it has loaded, or choose a smaller or faster model."
        ),
        LocalModelsCode::RequestRefused => format!(
            "The server at {endpoint} refused the request. Check that the chosen model is still installed and fits in memory."
        ),
        LocalModelsCode::InvalidReply => format!(
            "The model at {endpoint} did not answer in the requested format. Try again, or choose another model."
        ),
        LocalModelsCode::NothingToName => {
            "There are no layers to name yet. Send the page to Figma first.".to_string()
        }
        LocalModelsCode::Cancelled => "Naming the layers was stopped.".to_string(),
    }
}
