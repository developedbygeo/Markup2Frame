const OVERLAY_BUNDLE: &str =
    include_str!("../../../../../packages/inspect-overlay/dist/overlay.iife.js");

const PREVIEW_MARKER: &str = "m2f-preview";

pub fn is_preview_request(query: Option<&str>) -> bool {
    query.is_some_and(|query| query.split('&').any(|part| part == PREVIEW_MARKER))
}

pub fn with_inspect_overlay(mut page: Vec<u8>) -> Vec<u8> {
    page.extend_from_slice(b"\n<script>");
    page.extend_from_slice(OVERLAY_BUNDLE.as_bytes());
    page.extend_from_slice(b"</script>\n");
    page
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn recognises_only_the_preview_marker() {
        assert!(is_preview_request(Some("m2f-preview")));
        assert!(is_preview_request(Some("page=2&m2f-preview")));

        assert!(!is_preview_request(None));
        assert!(!is_preview_request(Some("")));
        assert!(!is_preview_request(Some("not-m2f-preview")));
        assert!(!is_preview_request(Some("m2f-preview=1")));
    }

    #[test]
    fn adds_the_overlay_after_the_page_so_the_doctype_stays_first() {
        let page = with_inspect_overlay(b"<!doctype html><p>page</p>".to_vec());
        let page = String::from_utf8(page).expect("utf-8");

        assert!(page.starts_with("<!doctype html><p>page</p>\n<script>"));
        assert!(page.ends_with("</script>\n"));
    }

    #[test]
    fn the_overlay_cannot_end_its_own_script_element_early() {
        assert!(!OVERLAY_BUNDLE.to_ascii_lowercase().contains("</script"));
    }
}
