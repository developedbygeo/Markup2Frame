import { parseLengthPercentage } from "./css-values.ts";
import type { BoxSize, Point } from "../types/index.ts";

const SHARE_BY_KEYWORD: Partial<Record<string, string>> = {
  left: "0%",
  top: "0%",
  center: "50%",
  right: "100%",
  bottom: "100%",
};

export interface GradientShape {
  shapeTokens: string[];
  center: Point;
}

export function parseGradientShape(cssShape: string, box: BoxSize): GradientShape | null {
  const tokens = cssShape.split(/\s+(?![^(]*\))/).filter((token) => token !== "");
  const positionStart = tokens.indexOf("at");
  const shapeTokens = positionStart === -1 ? tokens : tokens.slice(0, positionStart);
  const positionTokens = positionStart === -1 ? [] : tokens.slice(positionStart + 1);

  const center = parseCenter(positionTokens, box);
  return center === null ? null : { shapeTokens, center };
}

function parseCenter(positionTokens: string[], box: BoxSize): Point | null {
  const [cssX = "50%", cssY = "50%", ...unexpected] = positionTokens;
  const x = parseLengthPercentage(SHARE_BY_KEYWORD[cssX] ?? cssX, box.width);
  const y = parseLengthPercentage(SHARE_BY_KEYWORD[cssY] ?? cssY, box.height);
  return x === null || y === null || unexpected.length > 0 ? null : { x, y };
}
