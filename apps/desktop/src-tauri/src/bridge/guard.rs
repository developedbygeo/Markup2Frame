use axum::http::header::{AUTHORIZATION, HOST, ORIGIN};
use axum::http::HeaderMap;

const BEARER_PREFIX: &str = "Bearer ";
const FIGMA_PLUGIN_ORIGIN: &str = "null";
const ALLOWED_HOST_NAMES: &[&str] = &["localhost", "127.0.0.1"];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Rejection {
    ForbiddenHost,
    ForbiddenOrigin,
    Unauthorized,
}

pub fn check_host_and_origin(headers: &HeaderMap, port: u16) -> Result<(), Rejection> {
    let host = header_text(headers, HOST.as_str()).unwrap_or_default();
    let names_this_server = ALLOWED_HOST_NAMES
        .iter()
        .any(|name| host == format!("{name}:{port}"));
    if !names_this_server {
        return Err(Rejection::ForbiddenHost);
    }

    match header_text(headers, ORIGIN.as_str()) {
        None | Some(FIGMA_PLUGIN_ORIGIN) => Ok(()),
        Some(_) => Err(Rejection::ForbiddenOrigin),
    }
}

pub fn check_token(headers: &HeaderMap, expected_token: &str) -> Result<(), Rejection> {
    let given_token = header_text(headers, AUTHORIZATION.as_str())
        .and_then(|value| value.strip_prefix(BEARER_PREFIX))
        .unwrap_or_default();

    if is_same_secret(given_token.as_bytes(), expected_token.as_bytes()) {
        Ok(())
    } else {
        Err(Rejection::Unauthorized)
    }
}

fn header_text<'a>(headers: &'a HeaderMap, name: &str) -> Option<&'a str> {
    headers.get(name).and_then(|value| value.to_str().ok())
}

fn is_same_secret(given: &[u8], expected: &[u8]) -> bool {
    let differing_bits = given
        .iter()
        .zip(expected)
        .fold(0_u8, |difference, (given_byte, expected_byte)| {
            difference | (given_byte ^ expected_byte)
        });

    given.len() == expected.len() && !expected.is_empty() && differing_bits == 0
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::http::HeaderValue;

    const PORT: u16 = 48123;
    const TOKEN: &str = "correct-token";

    fn headers(entries: &[(&'static str, &'static str)]) -> HeaderMap {
        entries
            .iter()
            .map(|(name, value)| {
                (
                    name.parse().expect("header name"),
                    HeaderValue::from_static(value),
                )
            })
            .collect()
    }

    #[test]
    fn accepts_the_figma_plugin() {
        let request = headers(&[("host", "localhost:48123"), ("origin", "null")]);

        assert_eq!(check_host_and_origin(&request, PORT), Ok(()));
    }

    #[test]
    fn accepts_a_local_tool_that_sends_no_origin() {
        let request = headers(&[("host", "127.0.0.1:48123")]);

        assert_eq!(check_host_and_origin(&request, PORT), Ok(()));
    }

    #[test]
    fn rejects_a_host_that_is_not_this_server() {
        for host in [
            "evil.test",
            "evil.test:48123",
            "localhost",
            "localhost:9999",
            "localhost:48123.evil.test",
        ] {
            let request = headers(&[("host", host)]);

            assert_eq!(
                check_host_and_origin(&request, PORT),
                Err(Rejection::ForbiddenHost),
                "{host}"
            );
        }
        assert_eq!(
            check_host_and_origin(&HeaderMap::new(), PORT),
            Err(Rejection::ForbiddenHost)
        );
    }

    #[test]
    fn rejects_a_website_calling_from_the_browser() {
        let request = headers(&[("host", "localhost:48123"), ("origin", "https://evil.test")]);

        assert_eq!(
            check_host_and_origin(&request, PORT),
            Err(Rejection::ForbiddenOrigin)
        );
    }

    #[test]
    fn accepts_the_right_bearer_token() {
        let request = headers(&[("authorization", "Bearer correct-token")]);

        assert_eq!(check_token(&request, TOKEN), Ok(()));
    }

    #[test]
    fn rejects_a_missing_wrong_or_malformed_token() {
        let attempts = [
            headers(&[]),
            headers(&[("authorization", "Bearer wrong-token!!")]),
            headers(&[("authorization", "Bearer correct-toke")]),
            headers(&[("authorization", "correct-token")]),
            headers(&[("authorization", "Basic correct-token")]),
        ];

        for request in attempts {
            assert_eq!(
                check_token(&request, TOKEN),
                Err(Rejection::Unauthorized),
                "{request:?}"
            );
        }
    }

    #[test]
    fn never_accepts_an_empty_token() {
        let request = headers(&[("authorization", "Bearer ")]);

        assert_eq!(check_token(&request, ""), Err(Rejection::Unauthorized));
    }
}
