#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SkipReason {
    RemoteNotAllowed,
    NotFound,
    OutsideWorkspace,
    InvalidDataUrl,
    UnsupportedFormat,
    Unreadable,
    TooLarge,
    NotListed,
}

impl SkipReason {
    pub fn explanation(self) -> &'static str {
        match self {
            Self::RemoteNotAllowed => {
                "it is on another server, and the app does not download remote images. Save it into the workspace and reference it with a relative path"
            }
            Self::NotFound => "the file does not exist in the workspace",
            Self::OutsideWorkspace => "it points outside the workspace",
            Self::InvalidDataUrl => "its data: URL could not be decoded",
            Self::UnsupportedFormat => {
                "its format is not supported. Use PNG, JPEG, GIF, WebP, BMP or SVG"
            }
            Self::Unreadable => "the file is damaged or incomplete",
            Self::TooLarge => "it is larger than 20 MB",
            Self::NotListed => "the page did not say where it comes from",
        }
    }
}
