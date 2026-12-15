import type { DesignTree } from "@markup2frame/schema/types";

const UNNAMED_SOURCE = "untitled";

export function sourceKeysOf(tree: DesignTree): string[] {
  const sourceName = tree.source.workspace ?? tree.source.name ?? UNNAMED_SOURCE;
  return tree.roots.map((root) => `${sourceName}@${root.viewport.width}`);
}
