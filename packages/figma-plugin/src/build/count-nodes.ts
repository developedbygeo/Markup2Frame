import type { DesignTree, Node } from "@markup2frame/schema/types";

export const MAX_NODES = 20_000;

export function countNodes(tree: DesignTree): number {
  const countWithDescendants = (node: Node): number =>
    node.type === "FRAME"
      ? 1 + node.children.reduce((total, child) => total + countWithDescendants(child), 0)
      : 1;

  return tree.roots.reduce((total, root) => total + countWithDescendants(root), 0);
}
