import type { EdgeInsets, PageBox, Point } from "./types/index.ts";

const ROUNDING_FACTOR = 100;

export function roundToHundredths(value: number): number {
  const rounded = Math.round(value * ROUNDING_FACTOR) / ROUNDING_FACTOR;
  return rounded === 0 ? 0 : rounded;
}

export function roundBox(box: PageBox): PageBox {
  return {
    x: roundToHundredths(box.x),
    y: roundToHundredths(box.y),
    width: roundToHundredths(box.width),
    height: roundToHundredths(box.height),
  };
}

export function relativeTo(box: PageBox, origin: Point): PageBox {
  return roundBox({ ...box, x: box.x - origin.x, y: box.y - origin.y });
}

export function hasArea(box: PageBox): boolean {
  return box.width > 0 && box.height > 0;
}

export function unionOf(boxes: PageBox[]): PageBox | null {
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

export function insetBox(box: PageBox, insets: EdgeInsets): PageBox {
  return {
    x: box.x + insets.left,
    y: box.y + insets.top,
    width: Math.max(0, box.width - insets.left - insets.right),
    height: Math.max(0, box.height - insets.top - insets.bottom),
  };
}

export function rotatedBounds(box: PageBox, degrees: number): PageBox {
  const angle = (degrees * Math.PI) / 180;
  const cosine = Math.abs(Math.cos(angle));
  const sine = Math.abs(Math.sin(angle));
  const width = box.width * cosine + box.height * sine;
  const height = box.width * sine + box.height * cosine;
  return roundBox({
    x: box.x + (box.width - width) / 2,
    y: box.y + (box.height - height) / 2,
    width,
    height,
  });
}
