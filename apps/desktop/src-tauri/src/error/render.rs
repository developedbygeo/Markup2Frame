use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum RenderCode {
    InvalidViewport,
    NoViewport,
    TooManyViewports,
    WindowFailed,
    Timeout,
    ScriptFailed,
    InvalidResult,
    TooLarge,
}

pub fn render_message(code: RenderCode, viewport_width: u32, detail: Option<&str>) -> String {
    let reason = detail
        .map(|detail| format!(" ({detail})"))
        .unwrap_or_default();

    match code {
        RenderCode::InvalidViewport => format!(
            "A viewport {viewport_width} px wide cannot be rendered. Choose a width between 320 and 3840 px."
        ),
        RenderCode::NoViewport => {
            "There is no viewport width to convert at. Add one in the toolbar.".to_string()
        }
        RenderCode::TooManyViewports => {
            "At most 4 viewport widths can be converted in one go. Remove one in the toolbar."
                .to_string()
        }
        RenderCode::WindowFailed => format!(
            "The page could not be opened for rendering{reason}. Try again, and restart the app if it keeps happening."
        ),
        RenderCode::Timeout => format!(
            "The page did not finish rendering at {viewport_width} px in time. Check for scripts that never stop loading, then try again."
        ),
        RenderCode::ScriptFailed => format!(
            "The page could not be converted at {viewport_width} px{reason}. Check the page for script errors, then try again."
        ),
        RenderCode::InvalidResult => format!(
            "The page returned a result that is not a design{reason}. A script on the page may be interfering; try with scripts removed."
        ),
        RenderCode::TooLarge => {
            "The page is too large to convert in one go. Split it into smaller pages.".to_string()
        }
    }
}
