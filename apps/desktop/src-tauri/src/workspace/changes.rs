use std::path::{Path, PathBuf};

pub const IGNORED_FOLDERS: &[&str] = &[".m2f", ".git", "node_modules"];

pub fn changed_files<'a>(root: &Path, paths: impl IntoIterator<Item = &'a PathBuf>) -> Vec<String> {
    let mut changed: Vec<String> = paths
        .into_iter()
        .filter_map(|path| relative_workspace_path(root, path))
        .collect();

    changed.sort();
    changed.dedup();
    changed
}

fn relative_workspace_path(root: &Path, path: &Path) -> Option<String> {
    let relative = path.strip_prefix(root).ok()?;
    let names: Vec<String> = relative
        .components()
        .map(|component| component.as_os_str().to_string_lossy().into_owned())
        .collect();

    let is_inside_ignored_folder = names
        .iter()
        .any(|name| IGNORED_FOLDERS.contains(&name.as_str()));
    if names.is_empty() || is_inside_ignored_folder {
        return None;
    }
    Some(names.join("/"))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn root() -> PathBuf {
        PathBuf::from("workspaces").join("landing")
    }

    fn changed(relative_paths: &[&str]) -> Vec<String> {
        let paths: Vec<PathBuf> = relative_paths
            .iter()
            .map(|relative| root().join(relative))
            .collect();

        changed_files(&root(), &paths)
    }

    #[test]
    fn reports_paths_relative_to_the_workspace_with_forward_slashes() {
        let nested = Path::new("styles").join("site.css");
        let paths = [root().join("index.html"), root().join(nested)];

        assert_eq!(
            changed_files(&root(), &paths),
            ["index.html", "styles/site.css"]
        );
    }

    #[test]
    fn reports_each_file_once_in_a_stable_order() {
        assert_eq!(changed(&["b.css", "a.css", "b.css"]), ["a.css", "b.css"]);
    }

    #[test]
    fn ignores_folders_the_app_and_tools_own() {
        let ignored = [
            ".m2f/cache/tree.json",
            ".git/index",
            "node_modules/pkg/index.js",
            "site/node_modules/pkg/index.js",
        ];

        assert!(changed(&ignored).is_empty());
    }

    #[test]
    fn ignores_the_workspace_folder_itself_and_paths_outside_it() {
        let paths = [root(), PathBuf::from("elsewhere").join("index.html")];

        assert!(changed_files(&root(), &paths).is_empty());
    }
}
