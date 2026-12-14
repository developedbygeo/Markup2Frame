import { parsePixels } from "../styles/css-values.ts";
import type { FlexContainerStyle } from "../types/index.ts";
import { readBorderInsets, readPaddingInsets } from "./read-styles.ts";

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
