import type { Box, InspectedNode, Point } from "./types/index.ts";

export function nodeAt(nodesInPaintOrder: InspectedNode[], point: Point): InspectedNode | null {
  return nodesInPaintOrder.findLast((node) => contains(node, point)) ?? null;
}

function contains(box: Box, point: Point): boolean {
  const isInsideHorizontally = point.x >= box.x && point.x < box.x + box.width;
  const isInsideVertically = point.y >= box.y && point.y < box.y + box.height;
  return isInsideHorizontally && isInsideVertically;
}
