import type { RGBA, Stroke } from "@markup2frame/schema/types";
import { isVisibleColor, parseColor } from "./color.ts";
import { parsePixels } from "./css-values.ts";
import type { BorderSide, BorderSides, StyleMapping } from "../types/index.ts";

interface VisibleSide {
  weight: number;
  style: string;
  color: RGBA;
}

const STYLES_DRAWN_AS_SOLID_LINE = new Set(["solid", "dashed", "dotted"]);
const DASH_LENGTH_IN_WEIGHTS = 2;

export function mapBorder(sides: BorderSides): StyleMapping<Stroke | undefined> {
  const sidesInWeightOrder = [sides.top, sides.right, sides.bottom, sides.left];
  const visibleSides = sidesInWeightOrder.map(toVisibleSide);
  const drawnSides = visibleSides.filter((side) => side !== null);

  const [firstDrawnSide] = drawnSides;
  if (firstDrawnSide === undefined) {
    return { value: undefined, unsupported: [] };
  }

  const [top, right, bottom, left] = visibleSides.map((side) => side?.weight ?? 0);
  const stroke: Stroke = {
    paints: [{ type: "SOLID", color: firstDrawnSide.color }],
    weights: [top ?? 0, right ?? 0, bottom ?? 0, left ?? 0],
    align: "INSIDE",
  };

  const dash = dashPattern(firstDrawnSide);
  if (dash !== undefined) {
    stroke.dash = dash;
  }

  return { value: stroke, unsupported: describeLostDetail(drawnSides, firstDrawnSide) };
}

function toVisibleSide(side: BorderSide): VisibleSide | null {
  const weight = parsePixels(side.width) ?? 0;
  const color = parseColor(side.color);
  const isDrawn = side.style !== "none" && side.style !== "hidden" && weight > 0;
  if (!isDrawn || !isVisibleColor(color)) {
    return null;
  }
  return { weight, style: side.style, color };
}

function dashPattern(side: VisibleSide): number[] | undefined {
  if (side.style === "dashed") {
    const dashLength = side.weight * DASH_LENGTH_IN_WEIGHTS;
    return [dashLength, dashLength];
  }
  if (side.style === "dotted") {
    return [side.weight, side.weight];
  }
  return undefined;
}

function describeLostDetail(drawnSides: VisibleSide[], firstSide: VisibleSide): string[] {
  const unsupported: string[] = [];

  const hasMixedColors = drawnSides.some((side) => !isSameColor(side.color, firstSide.color));
  if (hasMixedColors) {
    unsupported.push("border colors differ per side");
  }

  const hasMixedStyles = drawnSides.some((side) => side.style !== firstSide.style);
  if (hasMixedStyles) {
    unsupported.push("border styles differ per side");
  }

  const unsupportedStyles = new Set(
    drawnSides.map((side) => side.style).filter((style) => !STYLES_DRAWN_AS_SOLID_LINE.has(style)),
  );
  for (const style of unsupportedStyles) {
    unsupported.push(`border-style: ${style}`);
  }
  return unsupported;
}

function isSameColor(first: RGBA, second: RGBA): boolean {
  return (
    first.r === second.r && first.g === second.g && first.b === second.b && first.a === second.a
  );
}
