import type { RGBA, Variable } from "@markup2frame/schema/types";
import { parsePixels } from "./css-values.ts";

type ColorResolver = (cssValue: string) => RGBA | null;

const REM_LENGTH = /^(-?\d*\.?\d+)rem$/;

export function parseTokenNumber(cssValue: string, rootFontSize: number): number | null {
  const pixels = parsePixels(cssValue);
  if (pixels !== null) {
    return pixels;
  }
  const rems = REM_LENGTH.exec(cssValue.trim())?.[1];
  return rems === undefined ? null : Number(rems) * rootFontSize;
}

export function toVariable(
  name: string,
  cssValue: string,
  rootFontSize: number,
  resolveColor: ColorResolver,
): Variable | null {
  const value = cssValue.trim();
  if (value === "") {
    return null;
  }
  const number = parseTokenNumber(value, rootFontSize);
  if (number !== null) {
    return { name, type: "NUMBER", value: number };
  }
  const color = resolveColor(value);
  return color === null ? null : { name, type: "COLOR", value: color };
}

export function declaresOnRoot(selectorText: string): boolean {
  return selectorText
    .split(",")
    .map((selector) => selector.trim().toLowerCase())
    .some((selector) => selector === ":root" || selector === "html");
}
