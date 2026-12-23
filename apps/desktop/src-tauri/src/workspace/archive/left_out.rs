use std::path::{Component, Path};

const FOLDERS_LEFT_OUT: &[&str] = &[".git", "node_modules"];
const MACHINE_SPECIFIC_FILE: &str = ".mcp.json";

pub fn is_left_out(relative: &Path) -> bool {
    let is_in_a_folder_left_out = relative.components().any(|component| {
        matches!(component, Component::Normal(name) if FOLDERS_LEFT_OUT.iter().any(|folder| name == *folder))
    });

    is_in_a_folder_left_out || relative == Path::new(MACHINE_SPECIFIC_FILE)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_page_its_files_and_the_snapshots() {
        for kept in [
            "index.html",
            "styles/site.css",
            ".m2f/snapshots/1/index.html",
        ] {
            assert!(!is_left_out(Path::new(kept)), "{kept}");
        }
    }

    #[test]
    fn leaves_out_version_control_and_installed_packages_at_any_depth() {
        for left_out in [
            ".git/config",
            "node_modules/a/index.js",
            "site/node_modules/b.js",
        ] {
            assert!(is_left_out(Path::new(left_out)), "{left_out}");
        }
    }

    #[test]
    fn leaves_out_the_agent_configuration_of_this_computer_only_at_the_root() {
        assert!(is_left_out(Path::new(".mcp.json")));
        assert!(!is_left_out(Path::new("examples/.mcp.json")));
    }
}
