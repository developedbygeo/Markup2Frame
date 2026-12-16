import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createBridgeClient } from "./bridge/bridge-client.ts";
import { readBridgeToken } from "./bridge/bridge-token.ts";
import { findBridge } from "./bridge/find-bridge.ts";
import { screenshotWorkspacePage } from "./screenshot/page-screenshot.ts";
import { createServer } from "./server.ts";
import type { Bridge } from "./types/index.ts";

async function connectToTheApp(): Promise<Bridge> {
  const token = await readBridgeToken(process.env);
  return createBridgeClient(await findBridge(token));
}

const server = createServer({
  connect: connectToTheApp,
  takeScreenshot: screenshotWorkspacePage,
});
await server.connect(new StdioServerTransport());
