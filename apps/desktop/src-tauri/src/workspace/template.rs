pub const INDEX_FILE_NAME: &str = "index.html";

pub const STARTER_PAGE: &str = include_str!("../../../../../templates/workspace/index.html");

pub const AGENT_GUIDES: &[(&str, &str)] = &[
    (
        "AGENTS.md",
        include_str!("../../../../../templates/workspace/AGENTS.md"),
    ),
    (
        "CLAUDE.md",
        include_str!("../../../../../templates/workspace/CLAUDE.md"),
    ),
];
