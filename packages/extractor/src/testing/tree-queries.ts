import type { DesignTree, FrameNode, Node, RectNode, TextNode } from "@markup2frame/schema/types";

export function allNodes(tree: DesignTree): Node[] {
  return tree.roots.flatMap((root) => root.children.flatMap(withDescendants));
}

export function textNodes(tree: DesignTree): TextNode[] {
  return allNodes(tree).filter((node) => node.type === "TEXT");
}

export function findText(tree: DesignTree, characters: string): TextNode {
  const textNode = textNodes(tree).find((node) => node.characters.startsWith(characters));
  if (textNode === undefined) {
    throw new Error(`No text node starts with "${characters}"`);
  }
  return textNode;
}

export function findFrame(tree: DesignTree, name: string): FrameNode {
  const frame = allNodes(tree).find((node) => node.type === "FRAME" && node.name === name);
  if (frame?.type !== "FRAME") {
    throw new Error(`No frame is named "${name}"`);
  }
  return frame;
}

export function findRect(tree: DesignTree, name: string): RectNode {
  const rect = allNodes(tree).find((node) => node.type === "RECT" && node.name === name);
  if (rect?.type !== "RECT") {
    throw new Error(`No rectangle is named "${name}"`);
  }
  return rect;
}

function withDescendants(node: Node): Node[] {
  if (node.type !== "FRAME") {
    return [node];
  }
  return [node, ...node.children.flatMap(withDescendants)];
}
