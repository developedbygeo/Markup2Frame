import type { DesignTree, Node, Warning } from "@markup2frame/schema/types";
import type { InspectionRequest } from "../types/index.ts";

const LONGEST_OUTLINE = 200;
const LONGEST_TEXT_SNIPPET = 40;
const INDENT = "  ";

export function inspectTree(tree: DesignTree, request: InspectionRequest): string {
  const start = request.nodeId === null ? null : findNode(tree.roots, request.nodeId);
  if (request.nodeId !== null && start === null) {
    return `The tree has no node with the id "${request.nodeId}".`;
  }

  const outlined = start === null ? tree.roots : [start];
  const lines: string[] = [];
  for (const node of outlined) {
    outline(node, 0, request.depth, lines);
  }
  const shown = lines.slice(0, LONGEST_OUTLINE);
  if (lines.length > LONGEST_OUTLINE) {
    shown.push(
      `… ${lines.length - LONGEST_OUTLINE} more lines; inspect a nodeId to see inside it.`,
    );
  }

  const warnings = warningsWithin(tree.warnings, outlined);
  return [...shown, "", warningsSection(warnings)].join("\n");
}

function outline(node: Node, level: number, depthLeft: number, lines: string[]): void {
  lines.push(`${INDENT.repeat(level)}${describeNode(node)}`);
  if (node.type !== "FRAME" || node.children.length === 0) {
    return;
  }
  if (depthLeft === 0) {
    lines.push(`${INDENT.repeat(level + 1)}… ${countNodes(node) - 1} nodes inside`);
    return;
  }
  for (const child of node.children) {
    outline(child, level + 1, depthLeft - 1, lines);
  }
}

function describeNode(node: Node): string {
  const box = `${round(node.x)},${round(node.y)} ${round(node.width)}×${round(node.height)}`;
  const parts = [node.id, node.type, JSON.stringify(node.name), box];
  if (node.type === "FRAME" && node.layout !== undefined) {
    parts.push(`layout=${node.layout.mode}`);
  }
  if (node.type === "TEXT") {
    parts.push(`text=${JSON.stringify(snippetOf(node.characters))}`);
  }
  return parts.join(" ");
}

function snippetOf(text: string): string {
  const singleLine = text.split(/\s+/).filter(Boolean).join(" ");
  return singleLine.length > LONGEST_TEXT_SNIPPET
    ? `${singleLine.slice(0, LONGEST_TEXT_SNIPPET)}…`
    : singleLine;
}

function warningsSection(warnings: Warning[]): string {
  if (warnings.length === 0) {
    return "No warnings here.";
  }
  const lines = warnings.map((warning) => {
    const where = warning.nodeId === undefined ? "" : ` (node ${warning.nodeId})`;
    return `- ${warning.code}: ${warning.message}${where}`;
  });
  return [`Warnings (${warnings.length}):`, ...lines].join("\n");
}

function warningsWithin(warnings: Warning[], nodes: Node[]): Warning[] {
  const ids = new Set<string>();
  for (const node of nodes) {
    collectIds(node, ids);
  }
  return warnings.filter((warning) => warning.nodeId === undefined || ids.has(warning.nodeId));
}

function collectIds(node: Node, ids: Set<string>): void {
  ids.add(node.id);
  if (node.type === "FRAME") {
    for (const child of node.children) {
      collectIds(child, ids);
    }
  }
}

function findNode(nodes: Node[], nodeId: string): Node | null {
  for (const node of nodes) {
    if (node.id === nodeId) {
      return node;
    }
    const inside = node.type === "FRAME" ? findNode(node.children, nodeId) : null;
    if (inside !== null) {
      return inside;
    }
  }
  return null;
}

function countNodes(node: Node): number {
  if (node.type !== "FRAME") {
    return 1;
  }
  return node.children.reduce((count, child) => count + countNodes(child), 1);
}

function round(value: number): number {
  return Math.round(value);
}
