import type { FrameNode, Node, Sizing } from "@markup2frame/schema/types";
import type { AutoLayoutPlan, ChildPlacement } from "../types/index.ts";

export function applyAutoLayout(frame: FrameNode, plan: AutoLayoutPlan): void {
  frame.layout = plan.layout;
  frame.sizing = plan.sizing;

  const isHorizontal = plan.layout.mode === "HORIZONTAL";
  for (const child of frame.children) {
    const placement = plan.placements.find((candidate) => candidate.id === child.id);
    if (placement !== undefined) {
      applyPlacement(child, placement, isHorizontal);
    }
  }
}

function applyPlacement(child: Node, placement: ChildPlacement, isHorizontal: boolean): void {
  if (placement.isOutOfFlow) {
    child.layoutPositioning = "ABSOLUTE";
    return;
  }
  if (!placement.fillsPrimary && !placement.fillsCounter) {
    return;
  }

  const fillsHorizontally = isHorizontal ? placement.fillsPrimary : placement.fillsCounter;
  const fillsVertically = isHorizontal ? placement.fillsCounter : placement.fillsPrimary;
  const ownSizing = child.sizing ?? defaultSizing(child);

  child.sizing = {
    h: fillsHorizontally ? "FILL" : ownSizing.h,
    v: fillsVertically ? "FILL" : ownSizing.v,
  };
  if (placement.fillsPrimary) {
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
