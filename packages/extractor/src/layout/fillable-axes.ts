import type { Node } from "@markup2frame/schema/types";
import type { FillableAxes } from "../types/index.ts";

export function fillableAxesOf(node: Node): FillableAxes {
  if (node.rotation !== undefined) {
    return { horizontal: false, vertical: false };
  }
  if (node.type !== "TEXT") {
    return { horizontal: true, vertical: true };
  }
  return { horizontal: node.autoResize === "HEIGHT", vertical: false };
}
