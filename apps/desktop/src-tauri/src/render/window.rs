use std::time::Duration;

use tauri::webview::PageLoadEvent;
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder};
use tokio::sync::mpsc;
use tokio::time::{sleep, timeout};

use super::navigation::{is_workspace_url, PAGE_URL};
use super::viewport::Viewport;
use crate::error::{AppError, AppResult, RenderCode};

const RENDER_WINDOW_LABEL: &str = "render";
const PAGE_LOAD_TIMEOUT: Duration = Duration::from_secs(15);
const CLOSE_CHECK_INTERVAL: Duration = Duration::from_millis(20);
const CLOSE_CHECK_ATTEMPTS: u32 = 100;

#[cfg(windows)]
const BROWSER_ARGUMENTS_FOR_SCALE_ONE: &str =
    "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --force-device-scale-factor=1";
#[cfg(windows)]
const RENDER_DATA_FOLDER: &str = "render-webview";

pub async fn open_render_window(app: &AppHandle, viewport: Viewport) -> AppResult<WebviewWindow> {
    let window_failed = |detail: String| {
        AppError::render_with_detail(RenderCode::WindowFailed, viewport.width, detail)
    };
    close_leftover_window(app).await;

    let page_url = PAGE_URL
        .parse()
        .map_err(|_| window_failed("the page address is invalid".to_string()))?;
    let (width, height) = viewport.window_size_on_display(display_scale(app));
    let (loaded_sender, mut loaded) = mpsc::unbounded_channel::<()>();

    let builder = WebviewWindowBuilder::new(
        app,
        RENDER_WINDOW_LABEL,
        WebviewUrl::CustomProtocol(page_url),
    )
    .title("Markup2Frame render")
    .inner_size(width, height)
    .decorations(false)
    .skip_taskbar(true)
    .focused(false)
    .visible(false)
    .on_navigation(is_workspace_url)
    .on_page_load(move |_window, payload| {
        if matches!(payload.event(), PageLoadEvent::Finished) {
            let _ = loaded_sender.send(());
        }
    });

    #[cfg(windows)]
    let builder = {
        let data_directory = app
            .path()
            .app_cache_dir()
            .map_err(|error| window_failed(error.to_string()))?
            .join(RENDER_DATA_FOLDER);
        builder
            .additional_browser_args(BROWSER_ARGUMENTS_FOR_SCALE_ONE)
            .data_directory(data_directory)
    };

    let window = builder
        .build()
        .map_err(|error| window_failed(error.to_string()))?;

    if timeout(PAGE_LOAD_TIMEOUT, loaded.recv()).await.is_err() {
        let _ = window.destroy();
        return Err(AppError::render(RenderCode::Timeout, viewport.width));
    }
    Ok(window)
}

async fn close_leftover_window(app: &AppHandle) {
    let Some(leftover) = app.get_webview_window(RENDER_WINDOW_LABEL) else {
        return;
    };
    let _ = leftover.destroy();

    for _ in 0..CLOSE_CHECK_ATTEMPTS {
        if app.get_webview_window(RENDER_WINDOW_LABEL).is_none() {
            return;
        }
        sleep(CLOSE_CHECK_INTERVAL).await;
    }
}

#[cfg(windows)]
fn display_scale(app: &AppHandle) -> f64 {
    app.primary_monitor()
        .ok()
        .flatten()
        .map_or(1.0, |monitor| monitor.scale_factor())
}

#[cfg(not(windows))]
fn display_scale(_app: &AppHandle) -> f64 {
    1.0
}
