use std::path::Path;
use std::process::Command;

#[cfg(target_os = "windows")]
const FILE_MANAGER: &str = "explorer";
#[cfg(target_os = "macos")]
const FILE_MANAGER: &str = "open";
#[cfg(all(unix, not(target_os = "macos")))]
const FILE_MANAGER: &str = "xdg-open";

pub fn reveal_folder(folder: &Path) -> bool {
    Command::new(FILE_MANAGER).arg(folder).spawn().is_ok()
}
