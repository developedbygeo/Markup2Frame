import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import type { WorkspacePage } from "../types/index.ts";
import { screenshotWorkspacePage } from "./page-screenshot.ts";

const TOKEN = "secret";
const FILES_PATH = "/workspaces/ws-1/files/";
const SCREENSHOT_TIMEOUT = 60_000;
const PNG_SIGNATURE = [137, 80, 78, 71];

const PAGE = `<!doctype html>
<link rel="stylesheet" href="styles/site.css">
<body style="margin:0"><div class="tall">Page</div>
<script>
  fetch("/publish", { method: "POST", body: "{}" }).catch(() => {});
  fetch("/workspaces").catch(() => {});
</script>`;
const STYLES = ".tall { height: 1500px; background: rgb(0, 128, 0); }";

interface ReceivedRequest {
  method: string;
  path: string;
  hadToken: boolean;
}

interface FakeBridge {
  server: Server;
  requests: ReceivedRequest[];
  page: WorkspacePage;
}

let runningBridge: Server | null = null;

function answer(request: IncomingMessage, response: ServerResponse): void {
  const isAuthorized = request.headers.authorization === `Bearer ${TOKEN}`;
  const files: Record<string, [string, string]> = {
    [FILES_PATH]: ["text/html", PAGE],
    [`${FILES_PATH}styles/site.css`]: ["text/css", STYLES],
  };
  const file = files[request.url ?? ""];

  if (!isAuthorized) {
    response.writeHead(401).end();
  } else if (file === undefined) {
    response.writeHead(404).end();
  } else {
    response.writeHead(200, { "Content-Type": file[0] }).end(file[1]);
  }
}

async function startFakeBridge(): Promise<FakeBridge> {
  const requests: ReceivedRequest[] = [];
  const server = createServer((request, response) => {
    requests.push({
      method: request.method ?? "",
      path: request.url ?? "",
      hadToken: request.headers.authorization !== undefined,
    });
    answer(request, response);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  runningBridge = server;

  const origin = `http://localhost:${(server.address() as AddressInfo).port}`;
  return {
    server,
    requests,
    page: {
      url: `${origin}${FILES_PATH}`,
      filesUrlPrefix: `${origin}${FILES_PATH}`,
      bridgeOrigin: origin,
      token: TOKEN,
    },
  };
}

afterEach(async () => {
  const bridge = runningBridge;
  runningBridge = null;
  if (bridge !== null) {
    await new Promise((resolve) => {
      bridge.close(resolve);
    });
  }
});

describe("screenshotWorkspacePage", () => {
  it(
    "screenshots the whole page with its stylesheet",
    async () => {
      const bridge = await startFakeBridge();

      const screenshot = await screenshotWorkspacePage(bridge.page, 400);

      expect([...screenshot.png.subarray(0, 4)]).toEqual(PNG_SIGNATURE);
      expect(screenshot.pageHeight).toBe(1500);
      expect(screenshot.shownHeight).toBe(1500);
      expect(bridge.requests.map((request) => request.path)).toContain(
        `${FILES_PATH}styles/site.css`,
      );
    },
    SCREENSHOT_TIMEOUT,
  );

  it(
    "gives the token only to requests for the workspace's files",
    async () => {
      const bridge = await startFakeBridge();

      await screenshotWorkspacePage(bridge.page, 400);

      const outsideTheFiles = bridge.requests.filter(
        (request) => !request.path.startsWith(FILES_PATH),
      );
      expect(outsideTheFiles).toEqual([]);
      expect(bridge.requests.every((request) => request.method === "GET")).toBe(true);
      expect(bridge.requests.every((request) => request.hadToken)).toBe(true);
    },
    SCREENSHOT_TIMEOUT,
  );

  it(
    "explains a page that cannot be loaded",
    async () => {
      const bridge = await startFakeBridge();
      const unknownWorkspace = {
        ...bridge.page,
        url: `${bridge.page.bridgeOrigin}/workspaces/ws-9/files/`,
        filesUrlPrefix: `${bridge.page.bridgeOrigin}/workspaces/ws-9/files/`,
      };

      await expect(screenshotWorkspacePage(unknownWorkspace, 400)).rejects.toThrow(
        "could not be loaded",
      );
    },
    SCREENSHOT_TIMEOUT,
  );
});
