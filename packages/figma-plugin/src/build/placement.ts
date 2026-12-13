import type { Node } from "@markup2frame/schema/types";
import type { ChildPlacement } from "../types/index.ts";

export function placeChild(child: Node, parentHasAutoLayout: boolean): ChildPlacement {
  const isInFlow = parentHasAutoLayout && child.layoutPositioning !== "ABSOLUTE";
  if (!isInFlow) {
    return { kind: "absolute", x: child.x, y: child.y, isInsideAutoLayout: parentHasAutoLayout };
  }

  return {
    kind: "flow",
    fillsHorizontally: child.sizing?.h === "FILL",
    fillsVertically: child.sizing?.v === "FILL",
    grows: (child.layoutGrow ?? 0) > 0,
  };
}
