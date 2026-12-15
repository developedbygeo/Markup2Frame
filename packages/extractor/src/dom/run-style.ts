import { isVisibleColor, parseColor } from "../styles/color.ts";
import { parsePixels } from "../styles/css-values.ts";
import { toFont } from "../text/font.ts";
import {
  mapDecoration,
  mapTextCase,
  parseLetterSpacing,
  parseLineHeight,
} from "../text/typography.ts";
import type { FontAvailabilityCheck, RunStyle, TextSegment } from "../types/index.ts";

export function readRunStyle(
  segment: TextSegment,
  isFontAvailable: FontAvailabilityCheck,
): RunStyle {
  const style = getComputedStyle(segment.styleSource);
  const color = parseColor(style.color);

  return {
    font: toFont(style.fontFamily, style.fontWeight, style.fontStyle, isFontAvailable),
    size: parsePixels(style.fontSize) ?? 0,
    lineHeight: parseLineHeight(style.lineHeight),
    letterSpacing: parseLetterSpacing(style.letterSpacing),
    fills: isVisibleColor(color) ? [{ type: "SOLID", color }] : [],
    decoration: mapDecoration(segment.isUnderlined, segment.isStruckThrough),
    textCase: mapTextCase(style.textTransform),
    link: segment.link,
  };
}
