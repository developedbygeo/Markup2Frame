import type { InspectedNode, Point } from "@markup2frame/inspect-overlay/types";
import type { DesignTree, FrameNode, Node, TextNode } from "@markup2frame/schema/types";
import type { InspectedViewport } from "@/types";

const KIND_BY_TYPE: Record<Node["type"], string> = {
  FRAME: "Frame",
  TEXT: "Text",
  RECT: "Rectangle",
  SVG: "Vector",
};
const SIZING_WORDS = { FIXED: "fixed", HUG: "hug", FILL: "fill" };
const PAGE_ORIGIN: Point = { x: 0, y: 0 };

type WarningsByNodeId = Map<string, string[]>;

export function inspectViewports(tree: DesignTree): InspectedViewport[] {
  const warningsByNodeId = groupWarningsByNode(tree);

  return tree.roots.map((root) => ({
    viewportWidth: root.viewport.width,
    nodes: inPaintOrder(root, PAGE_ORIGIN, warningsByNodeId),
  }));
}

function groupWarningsByNode(tree: DesignTree): WarningsByNodeId {
  const warningsByNodeId: WarningsByNodeId = new Map();
  for (const warning of tree.warnings) {
    if (warning.nodeId !== undefined) {
      const warnings = warningsByNodeId.get(warning.nodeId) ?? [];
      warnings.push(`${warning.code}: ${warning.message}`);
      warningsByNodeId.set(warning.nodeId, warnings);
    }
  }
  return warningsByNodeId;
}

function inPaintOrder(
  node: Node,
  parentOrigin: Point,
  warningsByNodeId: WarningsByNodeId,
): InspectedNode[] {
  const origin = { x: parentOrigin.x + node.x, y: parentOrigin.y + node.y };
  const inspected: InspectedNode = {
    id: node.id,
    kind: KIND_BY_TYPE[node.type],
    name: node.name,
    ...origin,
    width: node.width,
    height: node.height,
    details: describeNode(node),
    warnings: warningsByNodeId.get(node.id) ?? [],
  };

  const children = node.type === "FRAME" ? node.children : [];
  return [inspected, ...children.flatMap((child) => inPaintOrder(child, origin, warningsByNodeId))];
}

function describeNode(node: Node): string[] {
  const details = [`${Math.round(node.width)} × ${Math.round(node.height)}`];
  if (node.sizing !== undefined) {
    details.push(
      `Width ${SIZING_WORDS[node.sizing.h]}, height ${SIZING_WORDS[node.sizing.v]} in auto layout`,
    );
  }
  if (node.type === "FRAME") {
    details.push(describeLayout(node));
  }
  if (node.type === "TEXT") {
    details.push(...describeFont(node));
  }
  return details;
}

function describeLayout(frame: FrameNode): string {
  if (frame.layout === undefined) {
    return frame.children.length === 0
      ? "No children"
      : "No auto layout: children keep their positions";
  }

  const { mode, gap, wrap } = frame.layout;
  const wrapping = wrap === true ? ", wraps" : "";
  return `Auto layout: ${mode.toLowerCase()}, gap ${Math.round(gap)}${wrapping}`;
}

function describeFont(text: TextNode): string[] {
  const [firstRun] = text.runs;
  if (firstRun === undefined) {
    return [];
  }
  return [`${firstRun.font.family} ${firstRun.font.style}, ${firstRun.size} px`];
}
