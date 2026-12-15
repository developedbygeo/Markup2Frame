import type { Point } from "../types/index.ts";

const MATRIX_TOLERANCE = 0.0005;
const DEGREE_DECIMALS = 2;

export type TransformKind =
  | { kind: "NONE" }
  | { kind: "TRANSLATION" }
  | { kind: "ROTATION"; degrees: number; translation: Point }
  | { kind: "OTHER" };

export function classifyTransform(cssTransform: string): TransformKind {
  if (cssTransform.trim() === "none" || cssTransform.trim() === "") {
    return { kind: "NONE" };
  }
  const match = /^matrix\((.*)\)$/.exec(cssTransform.trim());
  const values = match?.[1]?.split(",").map(Number) ?? [];
  const [a, b, c, d, x, y] = values;
  if (
    values.length !== 6 ||
    values.some(Number.isNaN) ||
    a === undefined ||
    b === undefined ||
    c === undefined ||
    d === undefined ||
    x === undefined ||
    y === undefined
  ) {
    return { kind: "OTHER" };
  }

  const keepsShape = isClose(a, d) && isClose(b, -c) && isClose(a * a + b * b, 1);
  if (!keepsShape) {
    return { kind: "OTHER" };
  }
  const degrees = roundDegrees((Math.atan2(b, a) * 180) / Math.PI);
  if (degrees !== 0) {
    return { kind: "ROTATION", degrees, translation: { x, y } };
  }
  return x === 0 && y === 0 ? { kind: "NONE" } : { kind: "TRANSLATION" };
}

export function shiftThatKeepsTheCentre(
  fromOriginToCentre: Point,
  degrees: number,
  translation: Point,
): Point {
  const angle = (degrees * Math.PI) / 180;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const turned: Point = {
    x: fromOriginToCentre.x * cosine - fromOriginToCentre.y * sine,
    y: fromOriginToCentre.x * sine + fromOriginToCentre.y * cosine,
  };
  return {
    x: turned.x - fromOriginToCentre.x + translation.x,
    y: turned.y - fromOriginToCentre.y + translation.y,
  };
}

function roundDegrees(degrees: number): number {
  const rounded = Number(degrees.toFixed(DEGREE_DECIMALS));
  return rounded === 0 ? 0 : rounded;
}

function isClose(first: number, second: number): boolean {
  return Math.abs(first - second) <= MATRIX_TOLERANCE;
}
