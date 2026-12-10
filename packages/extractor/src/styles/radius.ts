import { parsePercentage, parsePixels, splitOutsideParentheses } from "./css-values.ts";
import type { BoxSize, CornerRadii, RadiusPerCorner } from "../types/index.ts";

export function mapRadius(corners: CornerRadii, box: BoxSize): RadiusPerCorner | undefined {
  const radii: RadiusPerCorner = [
    resolveCornerRadius(corners.topLeft, box),
    resolveCornerRadius(corners.topRight, box),
    resolveCornerRadius(corners.bottomRight, box),
    resolveCornerRadius(corners.bottomLeft, box),
  ];

  const isSquare = radii.every((radius) => radius === 0);
  return isSquare ? undefined : radii;
}

function resolveCornerRadius(cssRadius: string, box: BoxSize): number {
  const [horizontal = "0px", vertical = horizontal] = splitOutsideParentheses(cssRadius, " ");
  const horizontalRadius = resolveLength(horizontal, box.width);
  const verticalRadius = resolveLength(vertical, box.height);

  const largestRadiusThatFits = Math.min(box.width, box.height) / 2;
  return Math.min(horizontalRadius, verticalRadius, largestRadiusThatFits);
}

function resolveLength(cssLength: string, percentageBase: number): number {
  const percentage = parsePercentage(cssLength);
  if (percentage !== null) {
    return Math.max(0, percentage * percentageBase);
  }
  return Math.max(0, parsePixels(cssLength) ?? 0);
}
