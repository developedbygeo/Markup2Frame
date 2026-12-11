use super::endpoint::LocalEndpoint;

const TOKEN_WHEN_LM_STUDIO_NEEDS_NONE: &str = "lmstudio";

pub fn agent_environment(endpoint: &LocalEndpoint) -> Vec<(String, String)> {
    [
        ("ANTHROPIC_BASE_URL", endpoint.origin()),
        ("ANTHROPIC_AUTH_TOKEN", TOKEN_WHEN_LM_STUDIO_NEEDS_NONE),
        ("CLAUDE_CODE_ATTRIBUTION_HEADER", "0"),
    ]
    .into_iter()
    .map(|(name, value)| (name.to_string(), value.to_string()))
    .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn points_claude_code_at_the_local_server() {
        let endpoint = LocalEndpoint::parse(Some("http://127.0.0.1:4321")).expect("valid");

        let environment = agent_environment(&endpoint);

        assert_eq!(
            environment,
            [
                (
                    "ANTHROPIC_BASE_URL".to_string(),
                    "http://127.0.0.1:4321".to_string()
                ),
                ("ANTHROPIC_AUTH_TOKEN".to_string(), "lmstudio".to_string()),
                (
                    "CLAUDE_CODE_ATTRIBUTION_HEADER".to_string(),
                    "0".to_string()
                ),
            ]
        );
    }
}
