use crate::error::{AppError, AppResult, WorkspaceCode};

const MAX_NAME_LENGTH: usize = 100;
const FORBIDDEN_CHARACTERS: &[char] = &['<', '>', ':', '"', '/', '\\', '|', '?', '*'];

pub fn validate_workspace_name(name: &str) -> AppResult<&str> {
    let trimmed = name.trim();
    let is_usable = !trimmed.is_empty()
        && trimmed.chars().count() <= MAX_NAME_LENGTH
        && !trimmed.starts_with('.')
        && !trimmed.ends_with('.')
        && !trimmed.contains(FORBIDDEN_CHARACTERS)
        && !trimmed.chars().any(char::is_control);

    if is_usable {
        Ok(trimmed)
    } else {
        Err(AppError::workspace(WorkspaceCode::InvalidName, name))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_a_plain_name_and_trims_it() {
        assert_eq!(
            validate_workspace_name("  Landing page v2 "),
            Ok("Landing page v2")
        );
    }

    #[test]
    fn rejects_names_that_could_leave_the_workspaces_folder() {
        let unusable_names = [
            "",
            "   ",
            "..",
            ".hidden",
            "a/b",
            "a\\b",
            "C:evil",
            "name.",
            "tab\there",
        ];

        for name in unusable_names {
            assert_eq!(
                validate_workspace_name(name),
                Err(AppError::workspace(WorkspaceCode::InvalidName, name)),
                "{name:?} should be rejected"
            );
        }
    }

    #[test]
    fn rejects_a_name_that_is_too_long() {
        let name = "a".repeat(MAX_NAME_LENGTH + 1);

        assert!(validate_workspace_name(&name).is_err());
    }
}
