import { paintLayerOf } from "../layout/paint-order.ts";
import { parsePixels } from "../styles/css-values.ts";
import type { FlexContainerStyle, FlexItemHint } from "../types/index.ts";
import { readBorderInsets, readPaddingInsets } from "./read-styles.ts";

const OUT_OF_FLOW_POSITIONS = new Set(["absolute", "fixed"]);

export function readFlexContainerStyle(style: CSSStyleDeclaration): FlexContainerStyle {
  return {
    display: style.display,
    flexDirection: style.flexDirection,
    flexWrap: style.flexWrap,
    justifyContent: style.justifyContent,
    alignItems: style.alignItems,
    rowGap: parsePixels(style.rowGap) ?? 0,
    columnGap: parsePixels(style.columnGap) ?? 0,
    padding: readPaddingInsets(style),
    border: readBorderInsets(style),
  };
}

export function readFlexItemHint(style: CSSStyleDeclaration): FlexItemHint {
  return {
    isOutOfFlow: OUT_OF_FLOW_POSITIONS.has(style.position),
    flexGrow: Number(style.flexGrow) || 0,
    alignSelf: style.alignSelf,
    paintLayer: paintLayerOf(style.position, style.zIndex),
  };
}
