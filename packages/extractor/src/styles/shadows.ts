import type { RGBA, ShadowEffect } from "@markup2frame/schema/types";
import { parseColor } from "./color.ts";
import { parsePixels, splitOutsideParentheses } from "./css-values.ts";
import type { StyleMapping } from "../types/index.ts";

const OPAQUE_BLACK: RGBA = { r: 0, g: 0, b: 0, a: 1 };

export function mapShadows(cssBoxShadow: string): StyleMapping<ShadowEffect[]> {
  const mapping: StyleMapping<ShadowEffect[]> = { value: [], unsupported: [] };
  if (cssBoxShadow.trim() === "none" || cssBoxShadow.trim() === "") {
    return mapping;
  }

  for (const cssShadow of splitOutsideParentheses(cssBoxShadow, ",")) {
    const effect = parseShadow(cssShadow);
    if (effect === null) {
      mapping.unsupported.push(`box-shadow: ${cssShadow}`);
    } else {
      mapping.value.push(effect);
    }
  }
  return mapping;
}

function parseShadow(cssShadow: string): ShadowEffect | null {
  let isInset = false;
  let color = OPAQUE_BLACK;
  const lengths: number[] = [];

  for (const token of splitOutsideParentheses(cssShadow, " ")) {
    const length = parsePixels(token);
    const tokenColor = parseColor(token);

    if (token === "inset") {
      isInset = true;
    } else if (length !== null) {
      lengths.push(length);
    } else if (tokenColor !== null) {
      color = tokenColor;
    } else {
      return null;
    }
  }

  const [x, y, blur = 0, spread = 0, ...unexpected] = lengths;
  if (x === undefined || y === undefined || unexpected.length > 0) {
    return null;
  }

  return {
    type: isInset ? "INNER_SHADOW" : "DROP_SHADOW",
    color,
    x,
    y,
    blur: Math.max(0, blur),
    spread,
  };
}
