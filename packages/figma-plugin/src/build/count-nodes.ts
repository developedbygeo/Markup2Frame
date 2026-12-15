import type { DesignTree, Node } from "@markup2frame/schema/types";

export const MAX_NODES = 20_000;

export function countWithDescendants(node: Node): number {
  return node.type === "FRAME"
    ? 1 + node.children.reduce((total, child) => total + countWithDescendants(child), 0)
    : 1;
}

export function countNodes(tree: DesignTree): number {
  return tree.roots.reduce((total, root) => total + countWithDescendants(root), 0);
}
