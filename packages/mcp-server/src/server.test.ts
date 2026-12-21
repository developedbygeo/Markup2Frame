import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";
import { APP_NOT_RUNNING, BridgeError } from "./bridge/bridge-error.ts";
import { createServer } from "./server.ts";
import { toolbarTree } from "./testing/trees.ts";
import { NEEDS_A_NAME, NEEDS_ONE_SOURCE } from "./tools/workspace-to-convert.ts";
import type {
  Bridge,
  ExtractionRequest,
  NewWorkspace,
  PluginAck,
  WorkspacePage,
} from "./types/index.ts";

const WORKSPACE = { id: "ws-0123456789abcdef", name: "Landing" };
const CREATED_WORKSPACE_ID = "ws-fedcba9876543210";
const PNG_BYTES = new Uint8Array([137, 80, 78, 71]);

interface ContentPart {
  type: string;
  text?: string;
  data?: string;
  mimeType?: string;
}

interface ToolReply {
  isError?: boolean;
  content: ContentPart[];
}

interface FakeApp {
  createdWorkspaces: NewWorkspace[];
  extractions: ExtractionRequest[];
  published: string[];
  screenshots: { page: WorkspacePage; width: number }[];
  ack: PluginAck;
  isRunning: boolean;
}

function fakeApp(): FakeApp {
  return {
    createdWorkspaces: [],
    extractions: [],
    published: [],
    screenshots: [],
    ack: {
      treeEtag: '"abc"',
      nodeCount: 5,
      warnings: ["Inter was replaced by Arial"],
      error: null,
    },
    isRunning: true,
  };
}

function bridgeTo(app: FakeApp): Bridge {
  return {
    listWorkspaces: () => Promise.resolve([WORKSPACE]),
    createWorkspace: (workspace) => {
      app.createdWorkspaces.push(workspace);
      return Promise.resolve({ id: CREATED_WORKSPACE_ID, name: workspace.name });
    },
    extract: (request) => {
      app.extractions.push(request);
      return Promise.resolve({
        treeId: "tree-1",
        stats: { rootCount: 1, nodeCount: 5, warningCount: 1 },
        warnings: [{ code: "UNSUPPORTED_CSS", message: "filter: sepia(1)", nodeId: "n3" }],
      });
    },
    readTree: (treeId) =>
      treeId === "tree-1"
        ? Promise.resolve(toolbarTree())
        : Promise.reject(new BridgeError(`There is no design tree with the id "${treeId}".`)),
    publish: (treeId) => {
      app.published.push(treeId);
      return Promise.resolve({ etag: '"abc"', ack: app.ack });
    },
    workspacePage: (workspaceId) => ({
      url: `http://localhost:48123/workspaces/${workspaceId}/files/`,
      filesUrlPrefix: `http://localhost:48123/workspaces/${workspaceId}/files/`,
      bridgeOrigin: "http://localhost:48123",
      token: "secret",
    }),
  };
}

async function clientFor(app: FakeApp): Promise<Client> {
  const server = createServer({
    connect: () =>
      app.isRunning
        ? Promise.resolve(bridgeTo(app))
        : Promise.reject(new BridgeError(APP_NOT_RUNNING)),
    takeScreenshot: (page, width) => {
      app.screenshots.push({ page, width });
      return Promise.resolve({ png: PNG_BYTES, shownHeight: 900, pageHeight: 2400 });
    },
  });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test-agent", version: "0.0.0" });

  await server.connect(serverTransport);
  await client.connect(clientTransport);
  return client;
}

async function callTool(client: Client, name: string, input: Record<string, unknown>) {
  return (await client.callTool({ name, arguments: input })) as ToolReply;
}

function textOf(reply: ToolReply): string {
  return reply.content.map((part) => part.text ?? "").join("\n");
}

describe("the MCP server", () => {
  it("offers the five tools", async () => {
    const client = await clientFor(fakeApp());

    const { tools } = await client.listTools();

    expect(tools.map((tool) => tool.name).sort()).toEqual([
      "html_to_design_tree",
      "inspect_design_tree",
      "list_workspaces",
      "preview_screenshot",
      "send_to_figma",
    ]);
  });

  it("lists the open workspace with its id", async () => {
    const client = await clientFor(fakeApp());

    const reply = await callTool(client, "list_workspaces", {});

    expect(textOf(reply)).toContain("ws-0123456789abcdef  Landing");
  });

  it("converts a workspace at the default width and reports the warnings", async () => {
    const app = fakeApp();
    const client = await clientFor(app);

    const reply = await callTool(client, "html_to_design_tree", { workspaceId: WORKSPACE.id });

    expect(app.extractions).toEqual([
      { workspaceId: WORKSPACE.id, widths: [1440], smartLayout: false },
    ]);
    expect(textOf(reply)).toContain("treeId: tree-1");
    expect(textOf(reply)).toContain("5 layers in 1 viewport frame(s), 1 warning(s).");
    expect(textOf(reply)).toContain("- UNSUPPORTED_CSS: filter: sepia(1) (node n3)");
  });

  it("passes on the chosen widths and smart layout", async () => {
    const app = fakeApp();
    const client = await clientFor(app);

    await callTool(client, "html_to_design_tree", {
      workspaceId: WORKSPACE.id,
      widths: [1440, 390],
      smartLayout: true,
    });

    expect(app.extractions[0]).toEqual({
      workspaceId: WORKSPACE.id,
      widths: [1440, 390],
      smartLayout: true,
    });
  });

  it("creates a workspace from raw HTML and converts it", async () => {
    const app = fakeApp();
    const client = await clientFor(app);

    const reply = await callTool(client, "html_to_design_tree", {
      html: "<h1>Pricing</h1>",
      name: "Pricing page",
    });

    expect(app.createdWorkspaces).toEqual([{ name: "Pricing page", html: "<h1>Pricing</h1>" }]);
    expect(app.extractions).toEqual([
      { workspaceId: CREATED_WORKSPACE_ID, widths: [1440], smartLayout: false },
    ]);
    expect(textOf(reply)).toContain(
      `Created the workspace "Pricing page" and opened it in the app. workspaceId: ${CREATED_WORKSPACE_ID}`,
    );
    expect(textOf(reply)).toContain("treeId: tree-1");
  });

  it("asks for a name before creating a workspace from HTML", async () => {
    const app = fakeApp();
    const client = await clientFor(app);

    const reply = await callTool(client, "html_to_design_tree", { html: "<h1>Pricing</h1>" });

    expect(reply.isError).toBe(true);
    expect(textOf(reply)).toBe(NEEDS_A_NAME);
    expect(app.createdWorkspaces).toEqual([]);
  });

  it("takes a workspace or HTML, not both and not neither", async () => {
    const app = fakeApp();
    const client = await clientFor(app);

    for (const input of [{}, { workspaceId: WORKSPACE.id, html: "<p>Page</p>", name: "Page" }]) {
      const reply = await callTool(client, "html_to_design_tree", input);

      expect(reply.isError).toBe(true);
      expect(textOf(reply)).toBe(NEEDS_ONE_SOURCE);
    }
    expect(app.createdWorkspaces).toEqual([]);
    expect(app.extractions).toEqual([]);
  });

  it("refuses a width outside the supported range before calling the app", async () => {
    const app = fakeApp();
    const client = await clientFor(app);

    const reply = await callTool(client, "html_to_design_tree", {
      workspaceId: WORKSPACE.id,
      widths: [100],
    });

    expect(reply.isError).toBe(true);
    expect(app.extractions).toEqual([]);
  });

  it("inspects a tree as a compact outline instead of the full JSON", async () => {
    const client = await clientFor(fakeApp());

    const reply = await callTool(client, "inspect_design_tree", { treeId: "tree-1", depth: 1 });

    expect(textOf(reply)).toContain('n2 FRAME "header.toolbar" 40,40 400×44 layout=HORIZONTAL');
    expect(textOf(reply)).not.toContain('"fills"');
  });

  it("reports an unknown tree as a tool error", async () => {
    const client = await clientFor(fakeApp());

    const reply = await callTool(client, "inspect_design_tree", { treeId: "tree-9" });

    expect(reply.isError).toBe(true);
    expect(textOf(reply)).toContain('no design tree with the id "tree-9"');
  });

  it("returns the screenshot as an image and says when it is cut off", async () => {
    const app = fakeApp();
    const client = await clientFor(app);

    const reply = await callTool(client, "preview_screenshot", {
      workspaceId: WORKSPACE.id,
      width: 390,
    });

    expect(app.screenshots[0]?.width).toBe(390);
    expect(app.screenshots[0]?.page.url).toContain(`/workspaces/${WORKSPACE.id}/files/`);
    expect(reply.content[0]?.text).toContain("Top 390 × 900 px of a page that is 2400 px tall.");
    expect(reply.content[1]).toEqual({
      type: "image",
      data: Buffer.from(PNG_BYTES).toString("base64"),
      mimeType: "image/png",
    });
  });

  it("sends a tree to Figma and reports what the plugin built", async () => {
    const app = fakeApp();
    const client = await clientFor(app);

    const reply = await callTool(client, "send_to_figma", { treeId: "tree-1" });

    expect(app.published).toEqual(["tree-1"]);
    expect(textOf(reply)).toContain("The Figma plugin built 5 layers.");
    expect(textOf(reply)).toContain("- Inter was replaced by Arial");
  });

  it("reports a build the plugin failed as a tool error", async () => {
    const app = fakeApp();
    app.ack = { treeEtag: '"abc"', nodeCount: 0, warnings: [], error: "out of memory" };
    const client = await clientFor(app);

    const reply = await callTool(client, "send_to_figma", { treeId: "tree-1" });

    expect(reply.isError).toBe(true);
    expect(textOf(reply)).toBe("The Figma plugin could not build the design: out of memory");
  });

  it("asks the user to start the app when it is not running", async () => {
    const app = fakeApp();
    app.isRunning = false;
    const client = await clientFor(app);

    for (const [name, input] of [
      ["list_workspaces", {}],
      ["html_to_design_tree", { workspaceId: WORKSPACE.id }],
      ["send_to_figma", { treeId: "tree-1" }],
    ] as const) {
      const reply = await callTool(client, name, input);

      expect(reply.isError).toBe(true);
      expect(textOf(reply)).toBe(APP_NOT_RUNNING);
    }
  });
});
