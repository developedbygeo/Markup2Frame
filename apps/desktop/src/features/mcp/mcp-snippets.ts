import type { McpLaunch, McpSnippet } from "@/types";

const SERVER_NAME = "markup2frame";
const APP_PATH_VARIABLE = "MARKUP2FRAME_APP";
const NEEDS_NO_QUOTES = /^[A-Za-z0-9_./:=@-]+$/;

export function mcpSnippets(launch: McpLaunch): McpSnippet[] {
  return [
    {
      id: "claude-code",
      agent: "Claude Code",
      where: "Run once in a terminal.",
      text: claudeCodeCommand(launch),
    },
    {
      id: "claude-desktop",
      agent: "Claude Desktop",
      where: "Merge into claude_desktop_config.json.",
      text: claudeDesktopConfig(launch),
    },
    {
      id: "codex",
      agent: "Codex",
      where: "Add to ~/.codex/config.toml.",
      text: codexConfig(launch),
    },
  ];
}

export function claudeCodeCommand(launch: McpLaunch): string {
  const words = [
    "claude",
    "mcp",
    "add",
    SERVER_NAME,
    "--env",
    `${APP_PATH_VARIABLE}=${launch.appPath}`,
    "--",
    launch.command,
    ...launch.args,
  ];
  return words.map(quotedForShell).join(" ");
}

export function claudeDesktopConfig(launch: McpLaunch): string {
  const config = {
    mcpServers: {
      [SERVER_NAME]: {
        command: launch.command,
        args: launch.args,
        env: { [APP_PATH_VARIABLE]: launch.appPath },
      },
    },
  };
  return JSON.stringify(config, null, 2);
}

export function codexConfig(launch: McpLaunch): string {
  return [
    `[mcp_servers.${SERVER_NAME}]`,
    `command = ${JSON.stringify(launch.command)}`,
    `args = [${launch.args.map((argument) => JSON.stringify(argument)).join(", ")}]`,
    `env = { ${APP_PATH_VARIABLE} = ${JSON.stringify(launch.appPath)} }`,
  ].join("\n");
}

function quotedForShell(word: string): string {
  return NEEDS_NO_QUOTES.test(word) ? word : `"${word.replaceAll('"', '\\"')}"`;
}
