use std::path::Path;

const FALLBACK: &str = "application/octet-stream";

const CONTENT_TYPE_BY_EXTENSION: &[(&str, &str)] = &[
    ("html", "text/html; charset=utf-8"),
    ("htm", "text/html; charset=utf-8"),
    ("css", "text/css; charset=utf-8"),
    ("js", "text/javascript; charset=utf-8"),
    ("mjs", "text/javascript; charset=utf-8"),
    ("json", "application/json"),
    ("txt", "text/plain; charset=utf-8"),
    ("svg", "image/svg+xml"),
    ("png", "image/png"),
    ("jpg", "image/jpeg"),
    ("jpeg", "image/jpeg"),
    ("gif", "image/gif"),
    ("webp", "image/webp"),
    ("avif", "image/avif"),
    ("ico", "image/x-icon"),
    ("woff", "font/woff"),
    ("woff2", "font/woff2"),
    ("ttf", "font/ttf"),
    ("otf", "font/otf"),
];

pub fn content_type_for(path: &Path) -> &'static str {
    let extension = path
        .extension()
        .and_then(|extension| extension.to_str())
        .map(str::to_ascii_lowercase);

    CONTENT_TYPE_BY_EXTENSION
        .iter()
        .find(|(known, _)| Some(*known) == extension.as_deref())
        .map_or(FALLBACK, |(_, content_type)| content_type)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn recognises_extensions_regardless_of_case() {
        assert_eq!(
            content_type_for(Path::new("index.HTML")),
            "text/html; charset=utf-8"
        );
        assert_eq!(
            content_type_for(Path::new("fonts/inter.woff2")),
            "font/woff2"
        );
    }

    #[test]
    fn falls_back_to_binary_for_unknown_or_missing_extensions() {
        assert_eq!(content_type_for(Path::new("archive.zip")), FALLBACK);
        assert_eq!(content_type_for(Path::new("LICENSE")), FALLBACK);
    }
}
