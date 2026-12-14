import type { FrameNode, Node, Sizing } from "@markup2frame/schema/types";
import type { AutoLayoutPlan, ChildPlacement } from "../types/index.ts";

export function applyAutoLayout(frame: FrameNode, plan: AutoLayoutPlan): void {
  frame.layout = plan.layout;
  frame.sizing = plan.sizing;

  for (const child of frame.children) {
    const placement = plan.placements.find((candidate) => candidate.id === child.id);
    if (placement !== undefined) {
      applyPlacement(child, placement);
    }
  }
}

function applyPlacement(child: Node, placement: ChildPlacement): void {
  if (placement.isOutOfFlow) {
    child.layoutPositioning = "ABSOLUTE";
    return;
  }
  if (placement.gridCell !== undefined) {
    child.gridCell = placement.gridCell;
  }
  if (placement.fillsHorizontally || placement.fillsVertically) {
    const ownSizing = child.sizing ?? defaultSizing(child);
    child.sizing = {
      h: placement.fillsHorizontally ? "FILL" : ownSizing.h,
      v: placement.fillsVertically ? "FILL" : ownSizing.v,
    };
  }
  if (placement.grows) {
    child.layoutGrow = 1;
  }
}

function defaultSizing(node: Node): Sizing {
  if (node.type !== "TEXT") {
    return { h: "FIXED", v: "FIXED" };
  }
  return {
    h: node.autoResize === "WIDTH_AND_HEIGHT" ? "HUG" : "FIXED",
    v: node.autoResize === "NONE" ? "FIXED" : "HUG",
  };
}
