import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerTools } from "./tools/register-tools.ts";
import type { ServerDependencies } from "./types/index.ts";

const SERVER_NAME = "markup2frame";
const SERVER_VERSION = "0.0.0";

const INSTRUCTIONS =
  "Converts the HTML page of a Markup2Frame workspace into Figma layers. A usual loop: edit index.html, preview_screenshot, html_to_design_tree, inspect_design_tree to read the warnings, fix the HTML, then send_to_figma. To start from HTML that is not in a workspace yet, give html and a name to html_to_design_tree. The Markup2Frame app must be running.";

export function createServer(dependencies: ServerDependencies): McpServer {
  const server = new McpServer(
    { name: SERVER_NAME, version: SERVER_VERSION },
    { instructions: INSTRUCTIONS },
  );
  registerTools(server, dependencies);
  return server;
}
