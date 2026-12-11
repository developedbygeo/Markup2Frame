use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum ExtractCode {
    InvalidTree,
}

pub fn extract_message(code: ExtractCode, problems: &[String]) -> String {
    match code {
        ExtractCode::InvalidTree => format!(
            "The converted design is not valid, so it was not sent ({}). A script on the page may be interfering; try with scripts removed, and report this if it keeps happening.",
            problems.join("; ")
        ),
    }
}
