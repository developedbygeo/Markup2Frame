use std::path::Path;

const APP_COMMANDS: &[&str] = &[
    "workspace_create",
    "workspace_open",
    "file_read",
    "file_write",
    "extract",
];

const EXTRACTOR_BUNDLE: &str = "../../../packages/extractor/dist/extractor.iife.js";

fn main() {
    println!("cargo:rerun-if-changed={EXTRACTOR_BUNDLE}");
    assert!(
        Path::new(EXTRACTOR_BUNDLE).is_file(),
        "The extractor bundle is missing. Run `pnpm --filter @markup2frame/extractor build` first."
    );

    // Commands listed here are denied to every window unless a capability grants them.
    // Unlisted commands are callable from any window, including ones showing untrusted HTML.
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(APP_COMMANDS)),
    )
    .expect("failed to run tauri-build");
}
