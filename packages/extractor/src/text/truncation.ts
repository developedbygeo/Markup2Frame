import type { PageBox, TextBox, TruncationStyle } from "../types/index.ts";

const SINGLE_LINE_WHITE_SPACE = new Set(["nowrap", "pre"]);

export function maxLinesOf(style: TruncationStyle): number | null {
  if (style.overflowX === "visible") {
    return null;
  }
  const clampedLines = Number.parseInt(style.lineClamp, 10);
  if (clampedLines >= 1) {
    return clampedLines;
  }
  const endsWithEllipsis = style.textOverflow === "ellipsis";
  return endsWithEllipsis && SINGLE_LINE_WHITE_SPACE.has(style.whiteSpace) ? 1 : null;
}

export function truncateTextBox(
  textBox: TextBox,
  maxLines: number,
  containerContentBox: PageBox,
): TextBox {
  const lineCount = Math.min(textBox.lineCount, maxLines);
  const heightOfOneLine = textBox.box.height / textBox.lineCount;
  return {
    lineCount,
    box: {
      x: containerContentBox.x,
      width: containerContentBox.width,
      y: textBox.box.y,
      height: lineCount * heightOfOneLine,
    },
  };
}
