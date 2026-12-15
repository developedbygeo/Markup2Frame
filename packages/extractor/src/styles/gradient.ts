import type { GradientPaint } from "@markup2frame/schema/types";
import { parseAngle, splitOutsideParentheses } from "./css-values.ts";
import {
  parseGradientStops,
  roundForTransform,
  stopPositionAlong,
  toRadians,
} from "./gradient-stops.ts";
import type { BoxSize } from "../types/index.ts";

type GradientTransform = GradientPaint["transform"];

interface GradientLine {
  angleInDegrees: number;
  length: number;
}

const DEFAULT_ANGLE_IN_DEGREES = 180;

export function parseLinearGradient(cssGradient: string, box: BoxSize): GradientPaint | null {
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

  const stops = parseGradientStops(cssStops, stopPositionAlong(line.length));
  if (stops === null) {
    return null;
  }
  return { type: "GRADIENT_LINEAR", stops, transform: gradientTransform(line, box) };
}

function parseDirection(cssDirection: string, box: BoxSize): number | null {
  const angle = parseAngle(cssDirection);
  if (angle !== null) {
    return angle;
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

function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}
