use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum PtyCode {
    SpawnFailed,
    UnknownTerminal,
    WriteFailed,
    ResizeFailed,
}

pub fn pty_message(code: PtyCode, detail: Option<&str>) -> String {
    let reason = detail
        .map(|detail| format!(" ({detail})"))
        .unwrap_or_default();

    match code {
        PtyCode::SpawnFailed => format!(
            "The terminal could not be started{reason}. Check that your shell is installed, then open a new terminal tab."
        ),
        PtyCode::UnknownTerminal => {
            "That terminal has already closed. Open a new terminal tab.".to_string()
        }
        PtyCode::WriteFailed => format!(
            "Your input did not reach the terminal{reason}. The shell may have exited; open a new terminal tab."
        ),
        PtyCode::ResizeFailed => format!(
            "The terminal could not be resized{reason}. Text may wrap in the wrong place until you open a new tab."
        ),
    }
}
