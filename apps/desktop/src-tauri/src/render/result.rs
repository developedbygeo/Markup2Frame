use serde::Deserialize;
use serde_json::Value;

use crate::error::{AppError, AppResult, RenderCode};

const MAX_RESULT_BYTES: usize = 50 * 1024 * 1024;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
enum ExtractorOutcome {
    Ok(Value),
    Error(String),
}

pub fn parse_poll_reply(reply: &str, viewport_width: u32) -> AppResult<Option<Value>> {
    let invalid = |detail: &str| {
        AppError::render_with_detail(RenderCode::InvalidResult, viewport_width, detail)
    };
    if reply.len() > MAX_RESULT_BYTES {
        return Err(AppError::render(RenderCode::TooLarge, viewport_width));
    }

    let reported: Option<String> =
        serde_json::from_str(reply).map_err(|_| invalid("the result is not text"))?;
    let Some(serialized_outcome) = reported else {
        return Ok(None);
    };
    let outcome: ExtractorOutcome = serde_json::from_str(&serialized_outcome)
        .map_err(|_| invalid("the result is not a known outcome"))?;

    match outcome {
        ExtractorOutcome::Error(message) => Err(AppError::render_with_detail(
            RenderCode::ScriptFailed,
            viewport_width,
            message,
        )),
        ExtractorOutcome::Ok(result) if looks_like_extraction_result(&result) => Ok(Some(result)),
        ExtractorOutcome::Ok(_) => Err(invalid("the tree or its image list is missing")),
    }
}

fn looks_like_extraction_result(result: &Value) -> bool {
    result["tree"].is_object() && result["pendingImages"].is_array()
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    const WIDTH: u32 = 1440;

    fn reply_with(outcome: &Value) -> String {
        serde_json::to_string(&outcome.to_string()).expect("serializable")
    }

    fn error_code(reply: &str) -> RenderCode {
        match parse_poll_reply(reply, WIDTH) {
            Err(AppError::Render { code, .. }) => code,
            other => panic!("expected a render error, got {other:?}"),
        }
    }

    #[test]
    fn reports_nothing_while_the_page_is_still_working() {
        assert_eq!(parse_poll_reply("null", WIDTH), Ok(None));
    }

    #[test]
    fn returns_the_extraction_result() {
        let result = json!({ "tree": { "version": "0.1.0" }, "pendingImages": [] });

        let parsed = parse_poll_reply(&reply_with(&json!({ "ok": result })), WIDTH);

        assert_eq!(parsed, Ok(Some(result)));
    }

    #[test]
    fn passes_on_the_error_the_extractor_reported() {
        let reply = reply_with(&json!({ "error": "Error: scale factor is 2" }));

        assert_eq!(
            parse_poll_reply(&reply, WIDTH),
            Err(AppError::render_with_detail(
                RenderCode::ScriptFailed,
                WIDTH,
                "Error: scale factor is 2"
            ))
        );
    }

    #[test]
    fn rejects_a_result_the_page_made_up() {
        let made_up_replies = [
            "42".to_string(),
            "\"not json\"".to_string(),
            reply_with(&json!({ "surprise": true })),
            reply_with(&json!({ "ok": { "tree": "text", "pendingImages": [] } })),
            reply_with(&json!({ "ok": { "tree": {} } })),
        ];

        for reply in made_up_replies {
            assert_eq!(error_code(&reply), RenderCode::InvalidResult, "{reply}");
        }
    }

    #[test]
    fn rejects_a_result_that_is_too_large() {
        let oversized = "x".repeat(MAX_RESULT_BYTES + 1);

        assert_eq!(error_code(&oversized), RenderCode::TooLarge);
    }
}
