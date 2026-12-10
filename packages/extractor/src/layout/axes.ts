import type { AxisBox, AxisPoint, BoxSize, EdgeInsets, PageBox } from "../types/index.ts";

export function toAxisBox(box: PageBox, isHorizontal: boolean): AxisBox {
  if (isHorizontal) {
    return {
      primaryStart: box.x,
      primarySize: box.width,
      counterStart: box.y,
      counterSize: box.height,
    };
  }
  return {
    primaryStart: box.y,
    primarySize: box.height,
    counterStart: box.x,
    counterSize: box.width,
  };
}

export function contentAxisBox(
  frameSize: BoxSize,
  insets: EdgeInsets,
  isHorizontal: boolean,
): AxisBox {
  const contentBox: PageBox = {
    x: insets.left,
    y: insets.top,
    width: frameSize.width - insets.left - insets.right,
    height: frameSize.height - insets.top - insets.bottom,
  };
  return toAxisBox(contentBox, isHorizontal);
}

export function addInsets(first: EdgeInsets, second: EdgeInsets): EdgeInsets {
  return {
    top: first.top + second.top,
    right: first.right + second.right,
    bottom: first.bottom + second.bottom,
    left: first.left + second.left,
  };
}

export function distanceBetween(first: AxisPoint, second: AxisPoint): number {
  return Math.max(
    Math.abs(first.primary - second.primary),
    Math.abs(first.counter - second.counter),
  );
}
