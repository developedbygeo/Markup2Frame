import type { GradientPaint } from "@markup2frame/schema/types";
import { parseAngle, parsePercentage, splitOutsideParentheses } from "./css-values.ts";
import { parseGradientShape } from "./gradient-center.ts";
import { isColorStop, parseGradientStops, roundForTransform, toRadians } from "./gradient-stops.ts";
import type { BoxSize, Point } from "../types/index.ts";

const FULL_TURN_IN_DEGREES = 360;
const QUARTER_TURN_IN_DEGREES = 90;

export function parseConicGradient(cssGradient: string, box: BoxSize): GradientPaint | null {
  const match = /^conic-gradient\((.*)\)$/s.exec(cssGradient.trim());
  if (match?.[1] === undefined || box.width <= 0 || box.height <= 0) {
    return null;
  }

  const [firstArgument = "", ...otherArguments] = splitOutsideParentheses(match[1], ",");
  const startsWithStop = isColorStop(firstArgument);
  const start = parseStart(startsWithStop ? "" : firstArgument);
  const shape = start === null ? null : parseGradientShape(start.cssPosition, box);
  if (start === null || shape === null || shape.shapeTokens.length > 0) {
    return null;
  }

  const cssStops = startsWithStop ? [firstArgument, ...otherArguments] : otherArguments;
  const stops = parseGradientStops(cssStops, parseStopAngle);
  if (stops === null) {
    return null;
  }
  return {
    type: "GRADIENT_ANGULAR",
    stops,
    transform: angularTransform(shape.center, start.angleInDegrees, box),
  };
}

function parseStart(cssStart: string): { angleInDegrees: number; cssPosition: string } | null {
  const fromMatch = /^from\s+(\S+)\s*(.*)$/.exec(cssStart);
  if (fromMatch === null) {
    return { angleInDegrees: 0, cssPosition: cssStart };
  }
  const angleInDegrees = parseAngle(fromMatch[1] ?? "");
  return angleInDegrees === null ? null : { angleInDegrees, cssPosition: fromMatch[2] ?? "" };
}

function parseStopAngle(cssPosition: string): number | null {
  const angle = parseAngle(cssPosition);
  return angle === null ? parsePercentage(cssPosition) : angle / FULL_TURN_IN_DEGREES;
}

function angularTransform(
  center: Point,
  startAngleInDegrees: number,
  box: BoxSize,
): GradientPaint["transform"] {
  const turn = toRadians(QUARTER_TURN_IN_DEGREES - startAngleInDegrees);
  const cosine = Math.cos(turn);
  const sine = Math.sin(turn);
  const scale = Math.max(box.width, box.height);

  return [
    [
      roundForTransform((box.width * cosine) / scale),
      roundForTransform((-box.height * sine) / scale),
      roundForTransform(0.5 - (center.x * cosine - center.y * sine) / scale),
    ],
    [
      roundForTransform((box.width * sine) / scale),
      roundForTransform((box.height * cosine) / scale),
      roundForTransform(0.5 - (center.x * sine + center.y * cosine) / scale),
    ],
  ];
}
