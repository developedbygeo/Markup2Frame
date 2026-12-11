use tauri::Url;

pub const SCHEME: &str = "m2f";
pub const PAGE_URL: &str = "m2f://localhost/index.html";

const WINDOWS_SCHEME_HOST: &str = "m2f.localhost";

pub fn is_workspace_url(url: &Url) -> bool {
    let uses_workspace_scheme = url.scheme() == SCHEME;
    let is_windows_form_of_scheme = url.host_str() == Some(WINDOWS_SCHEME_HOST);
    let is_blank_page = url.as_str() == "about:blank";

    uses_workspace_scheme || is_windows_form_of_scheme || is_blank_page
}

#[cfg(test)]
mod tests {
    use super::*;

    fn url(text: &str) -> Url {
        text.parse().expect("valid url")
    }

    #[test]
    fn allows_pages_served_from_the_workspace() {
        for allowed in [
            PAGE_URL,
            "m2f://localhost/pages/about.html",
            "http://m2f.localhost/index.html",
            "about:blank",
        ] {
            assert!(is_workspace_url(&url(allowed)), "{allowed}");
        }
    }

    #[test]
    fn blocks_navigation_away_from_the_workspace() {
        for blocked in [
            "https://example.com/",
            "http://localhost:1420/",
            "file:///C:/Users/me/secret.txt",
            "http://m2f.localhost.evil.test/",
            "tauri://localhost/",
        ] {
            assert!(!is_workspace_url(&url(blocked)), "{blocked}");
        }
    }
}
