import { describe, expect, it } from "vitest";
import type { McpLaunch } from "@/types";
import { claudeCodeCommand, claudeDesktopConfig, codexConfig, mcpSnippets } from "./mcp-snippets";

const FROM_SOURCE: McpLaunch = {
  command: "node",
  args: ["C:\\dev\\Markup2Frame\\packages\\mcp-server\\src\\index.ts"],
  appPath: "C:\\Program Files\\Markup2Frame\\markup2frame.exe",
  runsFromSource: true,
};

const PUBLISHED: McpLaunch = {
  command: "npx",
  args: ["markup2frame-mcp"],
  appPath: "/Applications/Markup2Frame.app/Contents/MacOS/markup2frame",
  runsFromSource: false,
};

describe("claudeCodeCommand", () => {
  it("adds the server with the app's path in its environment", () => {
    expect(claudeCodeCommand(PUBLISHED)).toBe(
      "claude mcp add markup2frame --env MARKUP2FRAME_APP=/Applications/Markup2Frame.app/Contents/MacOS/markup2frame -- npx markup2frame-mcp",
    );
  });

  it("quotes paths with spaces or backslashes", () => {
    expect(claudeCodeCommand(FROM_SOURCE)).toBe(
      'claude mcp add markup2frame --env "MARKUP2FRAME_APP=C:\\Program Files\\Markup2Frame\\markup2frame.exe" -- node "C:\\dev\\Markup2Frame\\packages\\mcp-server\\src\\index.ts"',
    );
  });
});

describe("claudeDesktopConfig", () => {
  it("is JSON with the server under mcpServers", () => {
    expect(JSON.parse(claudeDesktopConfig(FROM_SOURCE))).toEqual({
      mcpServers: {
        markup2frame: {
          command: "node",
          args: [FROM_SOURCE.args[0]],
          env: { MARKUP2FRAME_APP: FROM_SOURCE.appPath },
        },
      },
    });
  });
});

describe("codexConfig", () => {
  it("is a TOML table with escaped Windows paths", () => {
    expect(codexConfig(FROM_SOURCE)).toBe(
      [
        "[mcp_servers.markup2frame]",
        'command = "node"',
        'args = ["C:\\\\dev\\\\Markup2Frame\\\\packages\\\\mcp-server\\\\src\\\\index.ts"]',
        'env = { MARKUP2FRAME_APP = "C:\\\\Program Files\\\\Markup2Frame\\\\markup2frame.exe" }',
      ].join("\n"),
    );
  });
});

describe("mcpSnippets", () => {
  it("offers one snippet per agent", () => {
    expect(mcpSnippets(PUBLISHED).map((snippet) => snippet.agent)).toEqual([
      "Claude Code",
      "Claude Desktop",
      "Codex",
    ]);
  });
});
