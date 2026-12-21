import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import type { ServerDependencies } from "../types/index.ts";
import {
  extractionReply,
  failureReply,
  publishedReply,
  screenshotReply,
  textReply,
  workspacesReply,
} from "./tool-replies.ts";
import { inspectTree } from "./tree-inspection.ts";
import { workspaceToConvert } from "./workspace-to-convert.ts";

const DEFAULT_VIEWPORT_WIDTH = 1440;
const DEFAULT_INSPECTION_DEPTH = 3;
const LONGEST_HTML = 1_500_000;

const workspaceId = z.string().describe("A workspace id from list_workspaces.");
const treeId = z.string().describe("A treeId returned by html_to_design_tree.");
const viewportWidth = z.number().int().min(320).max(3840);

async function answer(run: () => Promise<CallToolResult>): Promise<CallToolResult> {
  try {
    return await run();
  } catch (thrown) {
    return failureReply(thrown);
  }
}

export function registerTools(
  server: McpServer,
  { connect, takeScreenshot }: ServerDependencies,
): void {
  server.registerTool(
    "list_workspaces",
    {
      title: "List workspaces",
      description:
        "Lists the workspace that is open in the Markup2Frame app. Its id is what the other tools take.",
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    () =>
      answer(async () => {
        const bridge = await connect();
        return workspacesReply(await bridge.listWorkspaces());
      }),
  );

  server.registerTool(
    "html_to_design_tree",
    {
      title: "Convert a page to a Design Tree",
      description:
        "Renders a page in the app at each viewport width and converts it to a Design Tree of Figma layers. Give either workspaceId, to convert that workspace's index.html, or html with a name, to create a new workspace from that HTML, open it in the app and convert it. Returns a treeId, counts and the conversion warnings. Run it again with the workspaceId after editing the page.",
      inputSchema: {
        workspaceId: workspaceId.optional(),
        html: z
          .string()
          .min(1)
          .max(LONGEST_HTML)
          .optional()
          .describe(
            "A complete HTML page, with its CSS inline or in a style element. Creates a new workspace instead of using workspaceId.",
          ),
        name: z
          .string()
          .optional()
          .describe('Name of the workspace created from html, such as "Pricing page".'),
        widths: z
          .array(viewportWidth)
          .min(1)
          .max(4)
          .default([DEFAULT_VIEWPORT_WIDTH])
          .describe("Viewport widths in px; one frame is built per width."),
        smartLayout: z
          .boolean()
          .default(false)
          .describe("Also turn evenly spaced stacks of blocks into vertical auto layout."),
      },
    },
    (input) =>
      answer(async () => {
        const bridge = await connect();
        const { workspaceId: convertedId, created } = await workspaceToConvert(bridge, input);
        const extracted = await bridge.extract({
          workspaceId: convertedId,
          widths: input.widths,
          smartLayout: input.smartLayout,
        });
        return extractionReply(extracted, created);
      }),
  );

  server.registerTool(
    "inspect_design_tree",
    {
      title: "Inspect a Design Tree",
      description:
        "Shows a compact outline of a Design Tree: each layer's id, type, name, position, size, layout mode and text, plus the warnings. Give a nodeId to look inside one layer.",
      inputSchema: {
        treeId,
        nodeId: z.string().optional().describe("Only outline this layer and what is inside it."),
        depth: z
          .number()
          .int()
          .min(0)
          .max(12)
          .default(DEFAULT_INSPECTION_DEPTH)
          .describe("How many levels of children to show."),
      },
      annotations: { readOnlyHint: true },
    },
    (input) =>
      answer(async () => {
        const bridge = await connect();
        const tree = await bridge.readTree(input.treeId);
        return textReply(inspectTree(tree, { nodeId: input.nodeId ?? null, depth: input.depth }));
      }),
  );

  server.registerTool(
    "preview_screenshot",
    {
      title: "Screenshot the page",
      description:
        "Takes a screenshot of the workspace's page at one viewport width, to check how the HTML looks before converting it.",
      inputSchema: {
        workspaceId,
        width: viewportWidth.default(DEFAULT_VIEWPORT_WIDTH).describe("Viewport width in px."),
      },
      annotations: { readOnlyHint: true },
    },
    (input) =>
      answer(async () => {
        const bridge = await connect();
        const screenshot = await takeScreenshot(
          bridge.workspacePage(input.workspaceId),
          input.width,
        );
        return screenshotReply(screenshot, input.width);
      }),
  );

  server.registerTool(
    "send_to_figma",
    {
      title: "Send a Design Tree to Figma",
      description:
        "Publishes a Design Tree to the Markup2Frame plugin in Figma and waits up to 30 seconds for it to report what it built. The plugin must be open with auto-pull on.",
      inputSchema: { treeId },
    },
    (input) =>
      answer(async () => {
        const bridge = await connect();
        return publishedReply(await bridge.publish(input.treeId));
      }),
  );
}
