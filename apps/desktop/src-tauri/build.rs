const APP_COMMANDS: &[&str] = &[
    "workspace_create",
    "workspace_open",
    "file_read",
    "file_write",
];

fn main() {
    // Commands listed here are denied to every window unless a capability grants them.
    // Unlisted commands are callable from any window, including ones showing untrusted HTML.
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(APP_COMMANDS)),
    )
    .expect("failed to run tauri-build");
}
