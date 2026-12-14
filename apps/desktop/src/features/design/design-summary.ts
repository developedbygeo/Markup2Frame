import type { DesignTree, Node } from "@markup2frame/schema/types";
import { isWarningCode, WARNINGS } from "@markup2frame/schema/warnings";
import type { DesignSummary } from "@/types";

export function summariseDesign(tree: DesignTree): DesignSummary {
  const nodeNamesById = new Map<string, string>();
  for (const root of tree.roots) {
    collectNodeNames(root, nodeNamesById);
  }

  return {
    nodeCount: nodeNamesById.size,
    warnings: tree.warnings.map((warning) => {
      const nodeName = nodeNamesById.get(warning.nodeId ?? "") ?? null;
      return {
        code: warning.code,
        explanation: isWarningCode(warning.code) ? WARNINGS[warning.code] : null,
        message: warning.message,
        nodeId: nodeName === null ? null : (warning.nodeId ?? null),
        nodeName,
      };
    }),
  };
}

function collectNodeNames(node: Node, nodeNamesById: Map<string, string>): void {
  nodeNamesById.set(node.id, node.name);
  if (node.type === "FRAME") {
    for (const child of node.children) {
      collectNodeNames(child, nodeNamesById);
    }
  }
}

export function countLabel(count: number, singular: string): string {
  return count === 1 ? `1 ${singular}` : `${count} ${singular}s`;
}
