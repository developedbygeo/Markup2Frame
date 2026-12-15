import type { Node } from "@markup2frame/schema/types";
import type { AutoLayoutSpec, ChildPlacement } from "../types/index.ts";
import { figmaRotationOf, transformAboutCentre } from "./rotation.ts";

export function placeChild(child: Node, parentLayout: AutoLayoutSpec | null): ChildPlacement {
  const isInFlow = parentLayout !== null && child.layoutPositioning !== "ABSOLUTE";
  const isOutsideGridCells = parentLayout?.mode === "GRID" && child.gridCell === undefined;
  if (!isInFlow || isOutsideGridCells) {
    return {
      kind: "absolute",
      x: child.x,
      y: child.y,
      isInsideAutoLayout: parentLayout !== null,
      transform: transformAboutCentre(child),
    };
  }

  const fills = {
    rotation: figmaRotationOf(child),
    fillsHorizontally: child.sizing?.h === "FILL",
    fillsVertically: child.sizing?.v === "FILL",
  };
  if (child.gridCell !== undefined && parentLayout.mode === "GRID") {
    const { row, column, rowSpan = 1, columnSpan = 1 } = child.gridCell;
    const { horizontalAlign = "MIN", verticalAlign = "MIN" } = child.gridCell;
    return {
      kind: "grid",
      row,
      column,
      rowSpan,
      columnSpan,
      horizontalAlign,
      verticalAlign,
      ...fills,
    };
  }
  return { kind: "flow", ...fills, grows: (child.layoutGrow ?? 0) > 0 };
}
