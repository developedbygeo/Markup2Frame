import { parseResolvedTracks } from "../layout/grid-tracks.ts";
import { parsePixels } from "../styles/css-values.ts";
import type { GridContainerStyle } from "../types/index.ts";
import { readDeclaredValue } from "./declared-styles.ts";
import { readBorderInsets, readPaddingInsets } from "./read-styles.ts";

const GRID_DISPLAYS = new Set(["grid", "inline-grid"]);

export function isGridContainer(style: CSSStyleDeclaration): boolean {
  return GRID_DISPLAYS.has(style.display);
}

export function readGridContainerStyle(
  element: Element,
  style: CSSStyleDeclaration,
): GridContainerStyle {
  return {
    columnSizes: parseResolvedTracks(style.gridTemplateColumns),
    rowSizes: parseResolvedTracks(style.gridTemplateRows),
    columnTemplate: readDeclaredValue(element, "grid-template-columns"),
    rowTemplate: readDeclaredValue(element, "grid-template-rows"),
    columnGap: parsePixels(style.columnGap) ?? 0,
    rowGap: parsePixels(style.rowGap) ?? 0,
    justifyItems: style.justifyItems,
    alignItems: style.alignItems,
    alignContent: style.alignContent,
    padding: readPaddingInsets(style),
    border: readBorderInsets(style),
  };
}
