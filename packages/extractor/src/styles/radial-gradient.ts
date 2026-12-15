import type { GradientPaint } from "@markup2frame/schema/types";
import { parseLengthPercentage, splitOutsideParentheses } from "./css-values.ts";
import { parseGradientShape } from "./gradient-center.ts";
import {
  isColorStop,
  parseGradientStops,
  roundForTransform,
  stopPositionAlong,
} from "./gradient-stops.ts";
import type { BoxSize, Point } from "../types/index.ts";

interface Radii {
  horizontal: number;
  vertical: number;
}

type Extent = "closest-side" | "farthest-side" | "closest-corner" | "farthest-corner";

const EXTENTS = new Set<string>([
  "closest-side",
  "farthest-side",
  "closest-corner",
  "farthest-corner",
]);
const DEFAULT_EXTENT: Extent = "farthest-corner";

export function parseRadialGradient(cssGradient: string, box: BoxSize): GradientPaint | null {
  const match = /^radial-gradient\((.*)\)$/s.exec(cssGradient.trim());
  if (match?.[1] === undefined) {
    return null;
  }

  const [firstArgument = "", ...otherArguments] = splitOutsideParentheses(match[1], ",");
  const startsWithStop = isColorStop(firstArgument);
  const shape = parseGradientShape(startsWithStop ? "" : firstArgument, box);
  const radii = shape === null ? null : radiiOf(shape.shapeTokens, shape.center, box);
  if (shape === null || radii === null || radii.horizontal <= 0 || radii.vertical <= 0) {
    return null;
  }

  const cssStops = startsWithStop ? [firstArgument, ...otherArguments] : otherArguments;
  const stops = parseGradientStops(cssStops, stopPositionAlong(radii.horizontal));
  if (stops === null) {
    return null;
  }
  return { type: "GRADIENT_RADIAL", stops, transform: radialTransform(shape.center, radii, box) };
}

function radiiOf(shapeTokens: string[], center: Point, box: BoxSize): Radii | null {
  const sizeTokens = shapeTokens.filter((token) => token !== "circle" && token !== "ellipse");
  const [firstSize, secondSize, ...unexpected] = sizeTokens;
  if (unexpected.length > 0) {
    return null;
  }

  const isCircle =
    shapeTokens.includes("circle") || (sizeTokens.length === 1 && !isExtent(firstSize));
  if (firstSize === undefined || isExtent(firstSize)) {
    return secondSize === undefined
      ? radiiForExtent(firstSize ?? DEFAULT_EXTENT, isCircle, center, box)
      : null;
  }

  const horizontal = parseLengthPercentage(firstSize, box.width);
  const vertical =
    secondSize === undefined ? horizontal : parseLengthPercentage(secondSize, box.height);
  return horizontal === null || vertical === null ? null : { horizontal, vertical };
}

function isExtent(token: string | undefined): token is Extent {
  return token !== undefined && EXTENTS.has(token);
}

function radiiForExtent(extent: Extent, isCircle: boolean, center: Point, box: BoxSize): Radii {
  const toLeft = Math.abs(center.x);
  const toRight = Math.abs(box.width - center.x);
  const toTop = Math.abs(center.y);
  const toBottom = Math.abs(box.height - center.y);

  const usesClosest = extent.startsWith("closest");
  const pick = usesClosest ? Math.min : Math.max;
  const side: Radii = { horizontal: pick(toLeft, toRight), vertical: pick(toTop, toBottom) };

  if (extent.endsWith("side")) {
    const radius = pick(side.horizontal, side.vertical);
    return isCircle ? { horizontal: radius, vertical: radius } : side;
  }
  if (isCircle) {
    const radius = Math.hypot(side.horizontal, side.vertical);
    return { horizontal: radius, vertical: radius };
  }
  return { horizontal: side.horizontal * Math.SQRT2, vertical: side.vertical * Math.SQRT2 };
}

function radialTransform(center: Point, radii: Radii, box: BoxSize): GradientPaint["transform"] {
  const horizontalDiameter = 2 * radii.horizontal;
  const verticalDiameter = 2 * radii.vertical;
  return [
    [
      roundForTransform(box.width / horizontalDiameter),
      0,
      roundForTransform(0.5 - center.x / horizontalDiameter),
    ],
    [
      0,
      roundForTransform(box.height / verticalDiameter),
      roundForTransform(0.5 - center.y / verticalDiameter),
    ],
  ];
}
