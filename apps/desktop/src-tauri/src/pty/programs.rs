use std::env;
use std::path::PathBuf;

const EXACT_NAME: &str = "";
#[cfg(windows)]
const DEFAULT_WINDOWS_EXTENSIONS: &str = ".COM;.EXE;.BAT;.CMD";

pub fn is_program_installed(program: &str) -> bool {
    let Some(path) = env::var_os("PATH") else {
        return false;
    };
    let folders: Vec<PathBuf> = env::split_paths(&path).collect();

    is_plain_program_name(program) && is_in_folders(program, &folders, &executable_extensions())
}

fn is_plain_program_name(program: &str) -> bool {
    !program.is_empty()
        && program
            .chars()
            .all(|character| character.is_ascii_alphanumeric() || "._-".contains(character))
}

fn is_in_folders(program: &str, folders: &[PathBuf], extensions: &[String]) -> bool {
    folders.iter().any(|folder| {
        extensions
            .iter()
            .any(|extension| folder.join(format!("{program}{extension}")).is_file())
    })
}

#[cfg(windows)]
fn executable_extensions() -> Vec<String> {
    let listed = env::var("PATHEXT").unwrap_or_else(|_| DEFAULT_WINDOWS_EXTENSIONS.to_string());

    std::iter::once(EXACT_NAME.to_string())
        .chain(listed.split(';').map(str::to_ascii_lowercase))
        .filter(|extension| extension.is_empty() || extension.starts_with('.'))
        .collect()
}

#[cfg(not(windows))]
fn executable_extensions() -> Vec<String> {
    vec![EXACT_NAME.to_string()]
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    fn extensions(listed: &[&str]) -> Vec<String> {
        listed.iter().map(ToString::to_string).collect()
    }

    #[test]
    fn finds_a_program_by_its_exact_name() {
        let folder = tempfile::tempdir().expect("temp dir");
        fs::write(folder.path().join("claude"), b"").expect("file");
        let folders = [folder.path().to_path_buf()];

        assert!(is_in_folders("claude", &folders, &extensions(&[""])));
    }

    #[test]
    fn finds_a_program_through_an_executable_extension() {
        let folder = tempfile::tempdir().expect("temp dir");
        fs::write(folder.path().join("codex.cmd"), b"").expect("file");
        let folders = [folder.path().to_path_buf()];

        assert!(is_in_folders(
            "codex",
            &folders,
            &extensions(&["", ".exe", ".cmd"])
        ));
        assert!(!is_in_folders(
            "codex",
            &folders,
            &extensions(&["", ".exe"])
        ));
    }

    #[test]
    fn looks_in_every_folder_on_the_path() {
        let empty_folder = tempfile::tempdir().expect("temp dir");
        let tools_folder = tempfile::tempdir().expect("temp dir");
        fs::write(tools_folder.path().join("claude"), b"").expect("file");
        let folders = [
            empty_folder.path().to_path_buf(),
            tools_folder.path().to_path_buf(),
        ];

        assert!(is_in_folders("claude", &folders, &extensions(&[""])));
        assert!(!is_in_folders("codex", &folders, &extensions(&[""])));
    }

    #[test]
    fn does_not_mistake_a_folder_for_a_program() {
        let folder = tempfile::tempdir().expect("temp dir");
        fs::create_dir(folder.path().join("claude")).expect("folder");
        let folders = [folder.path().to_path_buf()];

        assert!(!is_in_folders("claude", &folders, &extensions(&[""])));
    }

    #[test]
    fn refuses_names_that_are_paths() {
        for name in [
            "",
            "../secret",
            "C:\\Windows\\notepad",
            "a/b",
            "name with space",
        ] {
            assert!(!is_plain_program_name(name), "{name:?}");
            assert!(!is_program_installed(name), "{name:?}");
        }
    }

    #[test]
    fn reports_a_program_that_is_not_installed() {
        assert!(!is_program_installed(
            "this-program-does-not-exist-anywhere"
        ));
    }

    #[test]
    fn includes_the_exact_name_among_the_extensions() {
        assert_eq!(
            executable_extensions().first().map(String::as_str),
            Some("")
        );
    }
}
