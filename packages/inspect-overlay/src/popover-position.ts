import type { Box, Point, Size } from "./types/index.ts";

export function placePopover(target: Box, popover: Size, viewport: Size, margin: number): Point {
  const below = target.y + target.height + margin;
  const above = target.y - popover.height - margin;
  const fitsBelow = below + popover.height <= viewport.height;
  const fitsAbove = above >= 0;

  let top = margin;
  if (fitsBelow) {
    top = below;
  } else if (fitsAbove) {
    top = above;
  }

  const furthestLeft = Math.max(0, viewport.width - popover.width);
  return { x: Math.min(Math.max(0, target.x), furthestLeft), y: top };
}
