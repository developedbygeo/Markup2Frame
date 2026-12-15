import type { DesignTree, FrameNode, Node } from "@markup2frame/schema/types";
import type { RepeatPlan } from "../../types/index.ts";
import { structureKeyOf } from "./structure-key.ts";

const FEWEST_REPEATS = 3;
const FEWEST_LAYERS_INSIDE = 2;

export const NO_REPEATS: RepeatPlan = { groupKeyByNodeId: new Map() };

export function findRepeatedFrames(tree: DesignTree): RepeatPlan {
  const keyByNodeId = new Map<string, string>();
  for (const root of tree.roots) {
    for (const child of root.children) {
      collectKeys(child, keyByNodeId);
    }
  }

  const repeatedKeys = keysSeenOften([...keyByNodeId.values()]);
  for (;;) {
    const chosen = new Map<string, string>();
    for (const root of tree.roots) {
      chooseOutermost(root.children, keyByNodeId, repeatedKeys, chosen);
    }

    const chosenKeys = [...chosen.values()];
    const keysChosenOften = keysSeenOften(chosenKeys);
    const keysChosenTooRarely = chosenKeys.filter((key) => !keysChosenOften.has(key));
    if (keysChosenTooRarely.length === 0) {
      return { groupKeyByNodeId: chosen };
    }
    for (const key of keysChosenTooRarely) {
      repeatedKeys.delete(key);
    }
  }
}

function collectKeys(node: Node, keyByNodeId: Map<string, string>): void {
  if (node.type !== "FRAME") {
    return;
  }
  if (countLayersInside(node) >= FEWEST_LAYERS_INSIDE) {
    keyByNodeId.set(node.id, structureKeyOf(node));
  }
  for (const child of node.children) {
    collectKeys(child, keyByNodeId);
  }
}

function countLayersInside(frame: FrameNode): number {
  return frame.children.reduce(
    (total, child) => total + 1 + (child.type === "FRAME" ? countLayersInside(child) : 0),
    0,
  );
}

function keysSeenOften(keys: string[]): Set<string> {
  const timesSeen = new Map<string, number>();
  for (const key of keys) {
    timesSeen.set(key, (timesSeen.get(key) ?? 0) + 1);
  }
  return new Set(keys.filter((key) => (timesSeen.get(key) ?? 0) >= FEWEST_REPEATS));
}

function chooseOutermost(
  nodes: Node[],
  keyByNodeId: ReadonlyMap<string, string>,
  repeatedKeys: ReadonlySet<string>,
  chosen: Map<string, string>,
): void {
  for (const node of nodes) {
    if (node.type !== "FRAME") {
      continue;
    }
    const key = keyByNodeId.get(node.id);
    if (key !== undefined && repeatedKeys.has(key)) {
      chosen.set(node.id, key);
    } else {
      chooseOutermost(node.children, keyByNodeId, repeatedKeys, chosen);
    }
  }
}
