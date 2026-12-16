use std::time::Duration;

use serde_json::{json, Value};
use ureq::Agent;

use crate::error::{AppError, AppResult, LocalModelsCode};
use crate::local_models::LocalEndpoint;

const CHAT_COMPLETIONS_PATH: &str = "/v1/chat/completions";
const REQUEST_TIMEOUT: Duration = Duration::from_secs(300);
const MAX_RESPONSE_BYTES: u64 = 4 * 1024 * 1024;

pub struct JsonRequest<'a> {
    pub model: &'a str,
    pub instructions: &'a str,
    pub input: &'a str,
    pub schema_name: &'a str,
    pub schema: Value,
}

pub fn complete_json(endpoint: &LocalEndpoint, request: &JsonRequest) -> AppResult<Value> {
    let error = |code| AppError::local_models(code, endpoint.origin());
    if request.model.trim().is_empty() {
        return Err(error(LocalModelsCode::NoModelChosen));
    }

    let agent: Agent = Agent::config_builder()
        .timeout_global(Some(REQUEST_TIMEOUT))
        .max_redirects(0)
        .http_status_as_error(false)
        .build()
        .into();

    let mut response = agent
        .post(endpoint.url(CHAT_COMPLETIONS_PATH))
        .header("Content-Type", "application/json")
        .send(request_body(request).to_string().as_str())
        .map_err(|failure| match failure {
            ureq::Error::Timeout(_) => error(LocalModelsCode::TimedOut),
            _ => error(LocalModelsCode::NotRunning),
        })?;

    if !response.status().is_success() {
        return Err(error(LocalModelsCode::RequestRefused));
    }
    let body = response
        .body_mut()
        .with_config()
        .limit(MAX_RESPONSE_BYTES)
        .read_to_string()
        .map_err(|_| error(LocalModelsCode::InvalidReply))?;

    reply_in(&body).ok_or_else(|| error(LocalModelsCode::InvalidReply))
}

fn request_body(request: &JsonRequest) -> Value {
    json!({
        "model": request.model,
        "messages": [
            { "role": "system", "content": request.instructions },
            { "role": "user", "content": request.input },
        ],
        "temperature": 0,
        "reasoning_effort": "none",
        "stream": false,
        "response_format": {
            "type": "json_schema",
            "json_schema": {
                "name": request.schema_name,
                "strict": true,
                "schema": request.schema,
            },
        },
    })
}

fn reply_in(response_body: &str) -> Option<Value> {
    let response: Value = serde_json::from_str(response_body).ok()?;
    let content = response.pointer("/choices/0/message/content")?.as_str()?;
    serde_json::from_str(content).ok()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{BufRead, BufReader, Read, Write};
    use std::net::{Ipv4Addr, TcpListener, TcpStream};
    use std::sync::mpsc::{channel, Receiver};
    use std::thread;

    const REPLY: &str =
        r#"{ "choices": [{ "message": { "role": "assistant", "content": "{\"answer\": 42}" } }] }"#;

    struct FakeServer {
        endpoint: LocalEndpoint,
        request_bodies: Receiver<String>,
    }

    fn fake_server(status: u16, response_body: &'static str) -> FakeServer {
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).expect("a free port");
        let port = listener.local_addr().expect("address").port();
        let (sender, request_bodies) = channel();

        thread::spawn(move || {
            for connection in listener.incoming() {
                let Ok(mut connection) = connection else {
                    return;
                };
                let _ = sender.send(read_request_body(&connection));
                let _ = write!(
                    connection,
                    "HTTP/1.1 {status} Status\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{response_body}",
                    response_body.len()
                );
            }
        });

        FakeServer {
            endpoint: LocalEndpoint::parse(Some(&format!("http://127.0.0.1:{port}")))
                .expect("valid endpoint"),
            request_bodies,
        }
    }

    fn read_request_body(connection: &TcpStream) -> String {
        let mut reader = BufReader::new(connection);
        let mut content_length = 0;
        loop {
            let mut line = String::new();
            if reader.read_line(&mut line).unwrap_or(0) == 0 || line == "\r\n" {
                break;
            }
            if let Some(length) = line.to_ascii_lowercase().strip_prefix("content-length:") {
                content_length = length.trim().parse().unwrap_or(0);
            }
        }
        let mut body = vec![0; content_length];
        let _ = reader.read_exact(&mut body);
        String::from_utf8_lossy(&body).into_owned()
    }

    fn request(model: &str) -> JsonRequest<'_> {
        JsonRequest {
            model,
            instructions: "Answer the question.",
            input: "What is six times seven?",
            schema_name: "answer",
            schema: json!({ "type": "object" }),
        }
    }

    fn error_code(result: AppResult<Value>) -> LocalModelsCode {
        match result {
            Err(AppError::LocalModels { code, .. }) => code,
            other => panic!("expected a local models error, got {other:?}"),
        }
    }

    #[test]
    fn returns_the_json_the_model_answered_with() {
        let server = fake_server(200, REPLY);

        let reply = complete_json(&server.endpoint, &request("gemma"));

        assert_eq!(reply, Ok(json!({ "answer": 42 })));
    }

    #[test]
    fn asks_for_an_answer_that_follows_the_schema() {
        let server = fake_server(200, REPLY);

        complete_json(&server.endpoint, &request("gemma")).expect("reply");

        let sent: Value =
            serde_json::from_str(&server.request_bodies.recv().expect("request")).expect("json");
        assert_eq!(sent["model"], "gemma");
        assert_eq!(sent["stream"], false);
        assert_eq!(sent["reasoning_effort"], "none");
        assert_eq!(sent["messages"][1]["content"], "What is six times seven?");
        assert_eq!(
            sent["response_format"],
            json!({
                "type": "json_schema",
                "json_schema": { "name": "answer", "strict": true, "schema": { "type": "object" } },
            })
        );
    }

    #[test]
    fn asks_for_a_model_before_calling_the_server() {
        let server = fake_server(200, REPLY);

        let result = complete_json(&server.endpoint, &request("  "));

        assert_eq!(error_code(result), LocalModelsCode::NoModelChosen);
        assert!(server.request_bodies.try_recv().is_err());
    }

    #[test]
    fn reports_a_request_the_server_refused() {
        let server = fake_server(404, r#"{ "error": "model not found" }"#);

        let result = complete_json(&server.endpoint, &request("missing"));

        assert_eq!(error_code(result), LocalModelsCode::RequestRefused);
    }

    #[test]
    fn reports_an_answer_that_is_not_the_requested_json() {
        let not_a_chat_reply = fake_server(200, "{}");
        let prose_instead_of_json = fake_server(
            200,
            r#"{ "choices": [{ "message": { "content": "Sure! The answer is 42." } }] }"#,
        );

        for server in [not_a_chat_reply, prose_instead_of_json] {
            let result = complete_json(&server.endpoint, &request("gemma"));

            assert_eq!(error_code(result), LocalModelsCode::InvalidReply);
        }
    }

    #[test]
    fn reports_that_nothing_is_running() {
        let free_port = TcpListener::bind((Ipv4Addr::LOCALHOST, 0))
            .and_then(|listener| listener.local_addr())
            .expect("a free port")
            .port();
        let endpoint =
            LocalEndpoint::parse(Some(&format!("http://127.0.0.1:{free_port}"))).expect("valid");

        let result = complete_json(&endpoint, &request("gemma"));

        assert_eq!(error_code(result), LocalModelsCode::NotRunning);
    }
}
