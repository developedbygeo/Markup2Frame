use axum::http::{HeaderName, HeaderValue};
use axum::response::Response;

const CORS_HEADERS: &[(&str, &str)] = &[
    ("access-control-allow-origin", "null"),
    ("access-control-allow-methods", "GET, POST, OPTIONS"),
    (
        "access-control-allow-headers",
        "authorization, content-type, if-none-match",
    ),
    ("access-control-expose-headers", "etag"),
    ("access-control-max-age", "600"),
    ("access-control-allow-private-network", "true"),
    ("vary", "Origin"),
];

pub fn with_cors(mut response: Response) -> Response {
    for (name, value) in CORS_HEADERS {
        response.headers_mut().insert(
            HeaderName::from_static(name),
            HeaderValue::from_static(value),
        );
    }
    response
}
