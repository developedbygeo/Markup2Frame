import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { ExtractedTree, PublishedTree, Screenshot, WorkspaceSummary } from "../types/index.ts";

const MOST_WARNINGS_LISTED = 30;

export function textReply(text: string): CallToolResult {
  return { content: [{ type: "text", text }] };
}

export function failureReply(thrown: unknown): CallToolResult {
  const message = thrown instanceof Error ? thrown.message : String(thrown);
  return { isError: true, content: [{ type: "text", text: message }] };
}

export function workspacesReply(workspaces: WorkspaceSummary[]): CallToolResult {
  if (workspaces.length === 0) {
    return textReply("No workspace is open in Markup2Frame. Open or create one in the app first.");
  }
  const lines = workspaces.map((workspace) => `- ${workspace.id}  ${workspace.name}`);
  return textReply(["Open workspaces (id, name):", ...lines].join("\n"));
}

export function extractionReply(
  extracted: ExtractedTree,
  created: WorkspaceSummary | null,
): CallToolResult {
  const { stats, warnings } = extracted;
  const lines = [
    ...(created === null
      ? []
      : [
          `Created the workspace "${created.name}" and opened it in the app. workspaceId: ${created.id}`,
        ]),
    `treeId: ${extracted.treeId}`,
    `${stats.nodeCount} layers in ${stats.rootCount} viewport frame(s), ${stats.warningCount} warning(s).`,
  ];
  for (const warning of warnings.slice(0, MOST_WARNINGS_LISTED)) {
    const where = warning.nodeId === undefined ? "" : ` (node ${warning.nodeId})`;
    lines.push(`- ${warning.code}: ${warning.message}${where}`);
  }
  if (warnings.length > MOST_WARNINGS_LISTED) {
    lines.push(
      `… ${warnings.length - MOST_WARNINGS_LISTED} more warnings; inspect_design_tree lists them per node.`,
    );
  }
  lines.push("Use inspect_design_tree to look at the layers, or send_to_figma to build them.");
  return textReply(lines.join("\n"));
}

export function publishedReply(published: PublishedTree): CallToolResult {
  const { ack } = published;
  if (ack.error !== null) {
    return failureReply(new Error(`The Figma plugin could not build the design: ${ack.error}`));
  }
  const lines = [`The Figma plugin built ${ack.nodeCount} layers.`];
  for (const warning of ack.warnings) {
    lines.push(`- ${warning}`);
  }
  return textReply(lines.join("\n"));
}

export function screenshotReply(screenshot: Screenshot, viewportWidth: number): CallToolResult {
  const isCutOff = screenshot.shownHeight < screenshot.pageHeight;
  const size = `${viewportWidth} × ${screenshot.shownHeight} px`;
  const note = isCutOff
    ? `Top ${size} of a page that is ${screenshot.pageHeight} px tall.`
    : `The whole page, ${size}.`;

  return {
    content: [
      {
        type: "text",
        text: `${note} Rendered by Chromium, which can differ slightly from the app.`,
      },
      {
        type: "image",
        data: Buffer.from(screenshot.png).toString("base64"),
        mimeType: "image/png",
      },
    ],
  };
}
