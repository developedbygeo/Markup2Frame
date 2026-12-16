// Prevents an extra console window on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    let wants_the_token =
        std::env::args().any(|argument| argument == markup2frame_lib::PRINT_BRIDGE_TOKEN_FLAG);
    if wants_the_token {
        markup2frame_lib::print_bridge_token();
    } else {
        markup2frame_lib::run();
    }
}
