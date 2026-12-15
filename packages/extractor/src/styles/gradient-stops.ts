import type { GradientPaint, RGBA } from "@markup2frame/schema/types";
import { parseColor } from "./color.ts";
import {
  clampToRatio,
  parsePercentage,
  parsePixels,
  splitOutsideParentheses,
} from "./css-values.ts";

type StopPositionParser = (cssPosition: string) => number | null;

interface SpecifiedStop {
  color: RGBA;
  position: number | null;
}

const TRANSFORM_DECIMALS = 6;

export function stopPositionAlong(lengthInPixels: number): StopPositionParser {
  return (cssPosition) => {
    const percentage = parsePercentage(cssPosition);
    if (percentage !== null) {
      return percentage;
    }
    const pixels = parsePixels(cssPosition);
    return pixels === null ? null : pixels / lengthInPixels;
  };
}

export function isColorStop(cssArgument: string): boolean {
  const [cssColor = ""] = splitOutsideParentheses(cssArgument, " ");
  return parseColor(cssColor) !== null;
}

export function parseGradientStops(
  cssStops: string[],
  parsePosition: StopPositionParser,
): GradientPaint["stops"] | null {
  const specifiedStops: SpecifiedStop[] = [];
  for (const cssStop of cssStops) {
    const stopsFromArgument = parseStop(cssStop, parsePosition);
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

function parseStop(cssStop: string, parsePosition: StopPositionParser): SpecifiedStop[] | null {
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
    const position = parsePosition(cssPosition);
    if (position === null) {
      return null;
    }
    stops.push({ color, position });
  }
  return stops;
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

export function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function roundForTransform(value: number): number {
  const rounded = Number(value.toFixed(TRANSFORM_DECIMALS));
  return rounded === 0 ? 0 : rounded;
}
