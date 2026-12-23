use std::path::Path;

const APP_COMMANDS: &[&str] = &[
    "workspace_create",
    "workspace_open",
    "workspace_export",
    "workspace_import",
    "file_read",
    "file_write",
    "snapshot_create",
    "snapshot_list",
    "snapshot_restore",
    "extract",
    "publish",
    "bridge_status",
    "bridge_token_get",
    "bridge_token_regenerate",
    "pty_spawn",
    "pty_write",
    "pty_resize",
    "pty_kill",
    "pty_program_installed",
    "local_models_list",
    "layer_names_suggest",
    "layer_names_cancel",
    "layer_names_apply",
    "mcp_launch_info",
    "mcp_add_to_workspace",
    "figma_plugin_install",
];

const EMBEDDED_FILES: &[&str] = &[
    "../../../packages/extractor/dist/extractor.iife.js",
    "../../../packages/inspect-overlay/dist/overlay.iife.js",
    "../../../packages/schema/dist/design-tree.schema.json",
    "../../../packages/mcp-server/dist/markup2frame-mcp.mjs",
    "../../../packages/figma-plugin/dist/code.js",
    "../../../packages/figma-plugin/dist/ui.html",
];

fn main() {
    for embedded_file in EMBEDDED_FILES {
        println!("cargo:rerun-if-changed={embedded_file}");
        assert!(
            Path::new(embedded_file).is_file(),
            "{embedded_file} is missing. Run `pnpm build:embedded` first."
        );
    }

    // Commands listed here are denied to every window unless a capability grants them.
    // Unlisted commands are callable from any window, including ones showing untrusted HTML.
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(APP_COMMANDS)),
    )
    .expect("failed to run tauri-build");
}
