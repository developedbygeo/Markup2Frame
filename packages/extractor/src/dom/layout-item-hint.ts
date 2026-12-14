import { paintLayerOf } from "../layout/paint-order.ts";
import type { LayoutItemHint } from "../types/index.ts";
import { readSpecifiedSizes } from "./declared-styles.ts";

const OUT_OF_FLOW_POSITIONS = new Set(["absolute", "fixed"]);

export const TEXT_ITEM_HINT: LayoutItemHint = {
  isOutOfFlow: false,
  flexGrow: 0,
  alignSelf: "auto",
  justifySelf: "auto",
  paintLayer: 0,
  specifiedSizes: { width: "AUTO", height: "AUTO" },
};

export function readLayoutItemHint(element: Element, style: CSSStyleDeclaration): LayoutItemHint {
  return {
    isOutOfFlow: OUT_OF_FLOW_POSITIONS.has(style.position),
    flexGrow: Number(style.flexGrow) || 0,
    alignSelf: style.alignSelf,
    justifySelf: style.justifySelf,
    paintLayer: paintLayerOf(style.position, style.zIndex),
    specifiedSizes: readSpecifiedSizes(element),
  };
}
