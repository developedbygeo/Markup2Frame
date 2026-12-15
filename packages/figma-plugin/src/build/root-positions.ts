import type { Box, PlacementAnchor, Point, Size } from "../types/index.ts";

export const GAP_BETWEEN_ROOTS = 100;

export function planRootPositions(
  rootSizes: Size[],
  previousPositions: (Point | null)[],
  anchor: PlacementAnchor,
): Point[] {
  const newRootSizes = rootSizes.filter((_, index) => (previousPositions[index] ?? null) === null);
  const rowStart = startOfRow(newRootSizes, anchor);

  let nextLeft = rowStart.x;
  return rootSizes.map((size, index) => {
    const previousPosition = previousPositions[index] ?? null;
    if (previousPosition !== null) {
      return previousPosition;
    }
    const position = { x: Math.round(nextLeft), y: Math.round(rowStart.y) };
    nextLeft += size.width + GAP_BETWEEN_ROOTS;
    return position;
  });
}

export function boundsOf(boxes: Box[]): Box | null {
  const [firstBox] = boxes;
  if (firstBox === undefined) {
    return null;
  }
  const left = Math.min(...boxes.map((box) => box.x));
  const top = Math.min(...boxes.map((box) => box.y));
  const right = Math.max(...boxes.map((box) => box.x + box.width));
  const bottom = Math.max(...boxes.map((box) => box.y + box.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

function startOfRow(sizes: Size[], anchor: PlacementAnchor): Point {
  if (anchor.kind === "BESIDE") {
    return { x: anchor.bounds.x + anchor.bounds.width + GAP_BETWEEN_ROOTS, y: anchor.bounds.y };
  }
  const gaps = GAP_BETWEEN_ROOTS * Math.max(0, sizes.length - 1);
  const rowWidth = sizes.reduce((width, size) => width + size.width, gaps);
  const tallestHeight = Math.max(0, ...sizes.map((size) => size.height));
  return { x: anchor.center.x - rowWidth / 2, y: anchor.center.y - tallestHeight / 2 };
}
