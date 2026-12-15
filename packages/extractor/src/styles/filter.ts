import type { BlurEffect } from "@markup2frame/schema/types";
import { parsePixels, splitOutsideParentheses } from "./css-values.ts";
import type { StyleMapping } from "../types/index.ts";

const FIGMA_RADIUS_PER_CSS_BLUR = 2;

export function mapFilter(cssFilter: string): StyleMapping<BlurEffect[]> {
  return mapBlur(cssFilter, "filter", "LAYER_BLUR");
}

export function mapBackdropFilter(cssBackdropFilter: string): StyleMapping<BlurEffect[]> {
  return mapBlur(cssBackdropFilter, "backdrop-filter", "BACKGROUND_BLUR");
}

function mapBlur(
  cssFilter: string,
  property: string,
  effectType: BlurEffect["type"],
): StyleMapping<BlurEffect[]> {
  const mapping: StyleMapping<BlurEffect[]> = { value: [], unsupported: [] };
  if (cssFilter.trim() === "none" || cssFilter.trim() === "") {
    return mapping;
  }

  for (const filterFunction of splitOutsideParentheses(cssFilter, " ")) {
    const blurLength = /^blur\((.*)\)$/.exec(filterFunction)?.[1];
    const blur = blurLength === undefined ? null : parsePixels(blurLength);
    const isFirstBlur = mapping.value.length === 0;

    if (blur === null || !isFirstBlur) {
      const [functionName = filterFunction] = filterFunction.split("(");
      mapping.unsupported.push(`${property}: ${functionName}`);
    } else if (blur > 0) {
      mapping.value.push({ type: effectType, radius: blur * FIGMA_RADIUS_PER_CSS_BLUR });
    }
  }
  return mapping;
}
