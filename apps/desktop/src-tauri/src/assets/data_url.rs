use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use percent_encoding::percent_decode_str;

use super::skip::SkipReason;

const PREFIX: &str = "data:";
const BASE64_MARKER: &str = ";base64";

pub fn is_data_url(url: &str) -> bool {
    url.starts_with(PREFIX)
}

pub fn decode_data_url(url: &str) -> Result<Vec<u8>, SkipReason> {
    let (header, payload) = url
        .strip_prefix(PREFIX)
        .and_then(|rest| rest.split_once(','))
        .ok_or(SkipReason::InvalidDataUrl)?;

    if header.ends_with(BASE64_MARKER) {
        STANDARD
            .decode(payload.trim())
            .map_err(|_| SkipReason::InvalidDataUrl)
    } else {
        Ok(percent_decode_str(payload).collect())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn decodes_base64_data() {
        assert_eq!(
            decode_data_url("data:image/png;base64,aGVsbG8="),
            Ok(b"hello".to_vec())
        );
    }

    #[test]
    fn decodes_percent_encoded_data() {
        assert_eq!(
            decode_data_url("data:image/svg+xml,%3Csvg%3E%3C/svg%3E"),
            Ok(b"<svg></svg>".to_vec())
        );
    }

    #[test]
    fn rejects_a_data_url_without_a_payload_separator() {
        assert_eq!(
            decode_data_url("data:image/png;base64"),
            Err(SkipReason::InvalidDataUrl)
        );
    }

    #[test]
    fn rejects_base64_that_does_not_decode() {
        assert_eq!(
            decode_data_url("data:image/png;base64,not base64!"),
            Err(SkipReason::InvalidDataUrl)
        );
    }

    #[test]
    fn recognises_data_urls() {
        assert!(is_data_url("data:image/png;base64,AAAA"));
        assert!(!is_data_url("http://m2f.localhost/image.png"));
    }
}
