#[cfg(not(windows))]
use std::env;

#[cfg(windows)]
use super::programs::is_program_installed;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ShellCommand {
    pub program: String,
    pub arguments: Vec<String>,
}

impl ShellCommand {
    pub fn new(program: &str, arguments: &[&str]) -> Self {
        Self {
            program: program.to_string(),
            arguments: arguments.iter().map(ToString::to_string).collect(),
        }
    }
}

#[cfg(windows)]
pub fn default_shell() -> ShellCommand {
    windows_shell(is_program_installed)
}

#[cfg(not(windows))]
pub fn default_shell() -> ShellCommand {
    unix_shell(env::var("SHELL").ok().as_deref())
}

#[cfg(any(windows, test))]
fn windows_shell(is_installed: impl Fn(&str) -> bool) -> ShellCommand {
    const MODERN_POWERSHELL: &str = "pwsh";
    const BUILT_IN_POWERSHELL: &str = "powershell";

    let program = if is_installed(MODERN_POWERSHELL) {
        MODERN_POWERSHELL
    } else {
        BUILT_IN_POWERSHELL
    };
    ShellCommand::new(&format!("{program}.exe"), &["-NoLogo"])
}

#[cfg(any(not(windows), test))]
fn unix_shell(login_shell: Option<&str>) -> ShellCommand {
    const FALLBACK_SHELL: &str = "/bin/sh";

    let program = login_shell
        .filter(|shell| !shell.is_empty())
        .unwrap_or(FALLBACK_SHELL);
    ShellCommand::new(program, &["-l"])
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn prefers_modern_powershell_when_it_is_installed() {
        let shell = windows_shell(|program| program == "pwsh");

        assert_eq!(shell, ShellCommand::new("pwsh.exe", &["-NoLogo"]));
    }

    #[test]
    fn falls_back_to_the_powershell_that_ships_with_windows() {
        let shell = windows_shell(|_| false);

        assert_eq!(shell, ShellCommand::new("powershell.exe", &["-NoLogo"]));
    }

    #[test]
    fn starts_the_users_login_shell_on_unix() {
        assert_eq!(
            unix_shell(Some("/bin/zsh")),
            ShellCommand::new("/bin/zsh", &["-l"])
        );
    }

    #[test]
    fn falls_back_to_sh_when_no_login_shell_is_set() {
        for unset in [None, Some("")] {
            assert_eq!(unix_shell(unset), ShellCommand::new("/bin/sh", &["-l"]));
        }
    }
}
