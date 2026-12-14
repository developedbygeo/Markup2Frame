use std::time::{Duration, Instant};

use serde_json::Value;
use tauri::{AppHandle, Manager, WebviewWindow};
use tokio::sync::{mpsc, Mutex};
use tokio::time::{sleep, timeout};

use super::options::ExtractionOptions;
use super::result::parse_poll_reply;
use super::script::{extraction_script, READ_RESULT};
use super::viewport::Viewport;
use super::window::open_render_window;
use crate::error::{AppError, AppResult, RenderCode};

const EXTRACTION_TIMEOUT: Duration = Duration::from_secs(20);
const POLL_INTERVAL: Duration = Duration::from_millis(25);
const POLL_REPLY_TIMEOUT: Duration = Duration::from_secs(2);

#[derive(Default)]
pub struct RenderQueue {
    one_render_at_a_time: Mutex<()>,
}

pub async fn extract_page(
    app: &AppHandle,
    viewport: Viewport,
    options: ExtractionOptions,
) -> AppResult<Value> {
    let queue = app.state::<RenderQueue>();
    let _turn = queue.one_render_at_a_time.lock().await;

    let window = open_render_window(app, viewport).await?;
    let result = run_extractor(&window, viewport, options).await;
    let _ = window.destroy();
    result
}

async fn run_extractor(
    window: &WebviewWindow,
    viewport: Viewport,
    options: ExtractionOptions,
) -> AppResult<Value> {
    let script_failed = |detail: String| {
        AppError::render_with_detail(RenderCode::ScriptFailed, viewport.width, detail)
    };
    window
        .eval(extraction_script(options))
        .map_err(|error| script_failed(error.to_string()))?;

    let deadline = Instant::now() + EXTRACTION_TIMEOUT;
    while Instant::now() < deadline {
        if let Some(reply) = read_result(window).await {
            if let Some(result) = parse_poll_reply(&reply, viewport.width)? {
                return Ok(result);
            }
        }
        sleep(POLL_INTERVAL).await;
    }
    Err(AppError::render(RenderCode::Timeout, viewport.width))
}

async fn read_result(window: &WebviewWindow) -> Option<String> {
    let (reply_sender, mut reply) = mpsc::unbounded_channel::<String>();

    window
        .eval_with_callback(READ_RESULT, move |json| {
            let _ = reply_sender.send(json);
        })
        .ok()?;

    timeout(POLL_REPLY_TIMEOUT, reply.recv()).await.ok()?
}
