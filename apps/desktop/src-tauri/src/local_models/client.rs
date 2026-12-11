use std::time::Duration;

use ureq::Agent;

use super::endpoint::LocalEndpoint;
use super::model_list::{parse_model_list, LocalModel};
use crate::error::{AppError, AppResult, LocalModelsCode};

const LM_STUDIO_MODELS_PATH: &str = "/api/v0/models";
const OPENAI_MODELS_PATH: &str = "/v1/models";
const REQUEST_TIMEOUT: Duration = Duration::from_secs(3);
const MAX_RESPONSE_BYTES: u64 = 1024 * 1024;
const NOT_FOUND: u16 = 404;

pub fn fetch_models(endpoint: &LocalEndpoint) -> AppResult<Vec<LocalModel>> {
    let invalid_response =
        || AppError::local_models(LocalModelsCode::InvalidResponse, endpoint.origin());

    let body = match get(endpoint, LM_STUDIO_MODELS_PATH)? {
        Some(body) => body,
        None => get(endpoint, OPENAI_MODELS_PATH)?.ok_or_else(invalid_response)?,
    };
    parse_model_list(&body).ok_or_else(invalid_response)
}

fn get(endpoint: &LocalEndpoint, path: &str) -> AppResult<Option<String>> {
    let error = |code| AppError::local_models(code, endpoint.origin());
    let agent: Agent = Agent::config_builder()
        .timeout_global(Some(REQUEST_TIMEOUT))
        .max_redirects(0)
        .http_status_as_error(false)
        .build()
        .into();

    let mut response = agent
        .get(endpoint.url(path))
        .call()
        .map_err(|_| error(LocalModelsCode::NotRunning))?;

    if response.status().as_u16() == NOT_FOUND {
        return Ok(None);
    }
    if !response.status().is_success() {
        return Err(error(LocalModelsCode::InvalidResponse));
    }
    response
        .body_mut()
        .with_config()
        .limit(MAX_RESPONSE_BYTES)
        .read_to_string()
        .map(Some)
        .map_err(|_| error(LocalModelsCode::InvalidResponse))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{BufRead, BufReader, Write};
    use std::net::{Ipv4Addr, TcpListener};
    use std::thread;

    const MODEL_LIST: &str = r#"{ "data": [{ "id": "google/gemma-4-e4b", "type": "llm" }] }"#;

    fn local_server(respond: fn(&str) -> (u16, &'static str)) -> LocalEndpoint {
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).expect("a free port");
        let port = listener.local_addr().expect("address").port();

        thread::spawn(move || {
            for connection in listener.incoming() {
                let Ok(mut connection) = connection else {
                    return;
                };
                let mut request_line = String::new();
                let _ = BufReader::new(&connection).read_line(&mut request_line);
                let path = request_line.split(' ').nth(1).unwrap_or_default();

                let (status, body) = respond(path);
                let _ = write!(
                    connection,
                    "HTTP/1.1 {status} Status\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
                    body.len()
                );
            }
        });

        LocalEndpoint::parse(Some(&format!("http://127.0.0.1:{port}"))).expect("valid endpoint")
    }

    fn error_code(result: AppResult<Vec<LocalModel>>) -> LocalModelsCode {
        match result {
            Err(AppError::LocalModels { code, .. }) => code,
            other => panic!("expected a local models error, got {other:?}"),
        }
    }

    #[test]
    fn reads_the_list_from_lm_studio() {
        let endpoint = local_server(|path| match path {
            LM_STUDIO_MODELS_PATH => (200, MODEL_LIST),
            _ => (500, ""),
        });

        let models = fetch_models(&endpoint).expect("models");

        assert_eq!(models[0].id, "google/gemma-4-e4b");
    }

    #[test]
    fn falls_back_to_the_openai_style_list_for_other_servers() {
        let endpoint = local_server(|path| match path {
            OPENAI_MODELS_PATH => (200, MODEL_LIST),
            _ => (404, ""),
        });

        let models = fetch_models(&endpoint).expect("models");

        assert_eq!(models.len(), 1);
    }

    #[test]
    fn reports_that_nothing_is_running() {
        let free_port = TcpListener::bind((Ipv4Addr::LOCALHOST, 0))
            .and_then(|listener| listener.local_addr())
            .expect("a free port")
            .port();
        let endpoint =
            LocalEndpoint::parse(Some(&format!("http://127.0.0.1:{free_port}"))).expect("valid");

        assert_eq!(
            error_code(fetch_models(&endpoint)),
            LocalModelsCode::NotRunning
        );
    }

    #[test]
    fn reports_a_server_that_is_not_a_model_server() {
        let not_json = local_server(|_| (200, "<html>hello</html>"));
        let no_list_at_all = local_server(|_| (404, ""));
        let failing = local_server(|_| (500, "oops"));

        for endpoint in [not_json, no_list_at_all, failing] {
            assert_eq!(
                error_code(fetch_models(&endpoint)),
                LocalModelsCode::InvalidResponse
            );
        }
    }

    #[test]
    fn does_not_follow_a_redirect_away_from_this_computer() {
        let redirecting = local_server(|_| (302, ""));

        assert_eq!(
            error_code(fetch_models(&redirecting)),
            LocalModelsCode::InvalidResponse
        );
    }
}
