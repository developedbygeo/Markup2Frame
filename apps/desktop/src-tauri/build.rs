fn main() {
    // Commands listed here are denied to every window unless a capability grants them.
    // Unlisted commands are callable from any window, including ones showing untrusted HTML.
    let commands: &[&str] = if std::env::var_os("CARGO_FEATURE_SPIKE").is_some() {
        &["spike_extract", "spike_ping"]
    } else {
        &[]
    };
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(commands)),
    )
    .expect("failed to run tauri-build");
}
