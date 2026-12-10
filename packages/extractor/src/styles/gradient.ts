import type { LinearGradientPaint, RGBA } from "@markup2frame/schema/types";
import { parseColor } from "./color.ts";
import {
  clampToRatio,
  parsePercentage,
  parsePixels,
  splitOutsideParentheses,
} from "./css-values.ts";
import type { BoxSize } from "../types/index.ts";

type GradientTransform = LinearGradientPaint["transform"];

interface GradientLine {
  angleInDegrees: number;
  length: number;
}

interface SpecifiedStop {
  color: RGBA;
  position: number | null;
}

const DEGREES_PER_ANGLE_UNIT: Partial<Record<string, number>> = {
  deg: 1,
  grad: 0.9,
  rad: 180 / Math.PI,
  turn: 360,
};
const DEFAULT_ANGLE_IN_DEGREES = 180;
const TRANSFORM_DECIMALS = 6;

export function parseLinearGradient(cssGradient: string, box: BoxSize): LinearGradientPaint | null {
  const match = /^linear-gradient\((.*)\)$/s.exec(cssGradient.trim());
  if (match?.[1] === undefined) {
    return null;
  }

  const [firstArgument = "", ...otherArguments] = splitOutsideParentheses(match[1], ",");
  const specifiedAngle = parseDirection(firstArgument, box);
  const angleInDegrees = specifiedAngle ?? DEFAULT_ANGLE_IN_DEGREES;
  const cssStops = specifiedAngle === null ? [firstArgument, ...otherArguments] : otherArguments;

  const line: GradientLine = { angleInDegrees, length: gradientLineLength(angleInDegrees, box) };
  if (line.length === 0) {
    return null;
  }

  const stops = parseStops(cssStops, line.length);
  if (stops === null) {
    return null;
  }
  return { type: "GRADIENT_LINEAR", stops, transform: gradientTransform(line, box) };
}

function parseDirection(cssDirection: string, box: BoxSize): number | null {
  const angleMatch = /^(-?\d*\.?\d+)(deg|grad|rad|turn)$/.exec(cssDirection);
  const degreesPerUnit = DEGREES_PER_ANGLE_UNIT[angleMatch?.[2] ?? ""];
  if (angleMatch?.[1] !== undefined && degreesPerUnit !== undefined) {
    return Number(angleMatch[1]) * degreesPerUnit;
  }

  if (!cssDirection.startsWith("to ")) {
    return null;
  }
  const keywords = new Set(cssDirection.split(/\s+/).slice(1));
  const horizontalSign = signOf(keywords, "right", "left");
  const upwardSign = signOf(keywords, "top", "bottom");
  return toDegrees(Math.atan2(horizontalSign * box.height, upwardSign * box.width));
}

function signOf(keywords: Set<string>, positiveKeyword: string, negativeKeyword: string): number {
  if (keywords.has(positiveKeyword)) {
    return 1;
  }
  return keywords.has(negativeKeyword) ? -1 : 0;
}

function gradientLineLength(angleInDegrees: number, box: BoxSize): number {
  const angle = toRadians(angleInDegrees);
  return Math.abs(box.width * Math.sin(angle)) + Math.abs(box.height * Math.cos(angle));
}

function gradientTransform(line: GradientLine, box: BoxSize): GradientTransform {
  const angle = toRadians(line.angleInDegrees);
  const along = { x: Math.sin(angle), y: -Math.cos(angle) };
  const across = { x: -along.y, y: along.x };
  const center = { x: box.width / 2, y: box.height / 2 };

  const acrossLength =
    Math.abs(box.width * Math.cos(angle)) + Math.abs(box.height * Math.sin(angle));
  const centerAlongLine = center.x * along.x + center.y * along.y;
  const centerAcrossLine = center.x * across.x + center.y * across.y;

  return [
    [
      roundForTransform((along.x * box.width) / line.length),
      roundForTransform((along.y * box.height) / line.length),
      roundForTransform(0.5 - centerAlongLine / line.length),
    ],
    [
      roundForTransform((across.x * box.width) / acrossLength),
      roundForTransform((across.y * box.height) / acrossLength),
      roundForTransform(0.5 - centerAcrossLine / acrossLength),
    ],
  ];
}

function parseStops(cssStops: string[], lineLength: number): LinearGradientPaint["stops"] | null {
  const specifiedStops: SpecifiedStop[] = [];
  for (const cssStop of cssStops) {
    const stopsFromArgument = parseStop(cssStop, lineLength);
    if (stopsFromArgument === null) {
      return null;
    }
    specifiedStops.push(...stopsFromArgument);
  }
  if (specifiedStops.length < 2) {
    return null;
  }

  const positions = resolveStopPositions(specifiedStops.map((stop) => stop.position));
  return specifiedStops.map((stop, index) => ({
    pos: clampToRatio(positions[index] ?? 0),
    color: stop.color,
  }));
}

function parseStop(cssStop: string, lineLength: number): SpecifiedStop[] | null {
  const [cssColor = "", ...cssPositions] = splitOutsideParentheses(cssStop, " ");
  const color = parseColor(cssColor);
  if (color === null) {
    return null;
  }
  if (cssPositions.length === 0) {
    return [{ color, position: null }];
  }

  const stops: SpecifiedStop[] = [];
  for (const cssPosition of cssPositions) {
    const position = parseStopPosition(cssPosition, lineLength);
    if (position === null) {
      return null;
    }
    stops.push({ color, position });
  }
  return stops;
}

function parseStopPosition(cssPosition: string, lineLength: number): number | null {
  const percentage = parsePercentage(cssPosition);
  if (percentage !== null) {
    return percentage;
  }
  const pixels = parsePixels(cssPosition);
  return pixels === null ? null : pixels / lineLength;
}

function resolveStopPositions(specifiedPositions: (number | null)[]): number[] {
  const lastIndex = specifiedPositions.length - 1;
  const resolvedPositions: number[] = [];
  let stopsWaitingForNextPosition = 0;

  specifiedPositions.forEach((specifiedPosition, index) => {
    const position = specifiedPosition ?? defaultEdgePosition(index, lastIndex);
    if (position === null) {
      stopsWaitingForNextPosition += 1;
      return;
    }

    const previousPosition = resolvedPositions.at(-1) ?? position;
    const currentPosition = Math.max(position, previousPosition);
    const stepCount = stopsWaitingForNextPosition + 1;
    for (let step = 1; step <= stepCount; step += 1) {
      const progress = step / stepCount;
      resolvedPositions.push(previousPosition + (currentPosition - previousPosition) * progress);
    }
    stopsWaitingForNextPosition = 0;
  });

  return resolvedPositions;
}

function defaultEdgePosition(index: number, lastIndex: number): number | null {
  if (index === 0) {
    return 0;
  }
  return index === lastIndex ? 1 : null;
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

function roundForTransform(value: number): number {
  const rounded = Number(value.toFixed(TRANSFORM_DECIMALS));
  return rounded === 0 ? 0 : rounded;
}
