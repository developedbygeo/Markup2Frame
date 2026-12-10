import { unionOf } from "../geometry.ts";
import type { PageBox, TextBox, TextBoxInput } from "../types/index.ts";

export function countLines(lineRects: PageBox[]): number {
  const rectsFromTop = [...lineRects].sort((first, second) => first.y - second.y);
  let lineCount = 0;
  let currentLineBottom = Number.NEGATIVE_INFINITY;

  for (const rect of rectsFromTop) {
    const verticalCenter = rect.y + rect.height / 2;
    if (verticalCenter > currentLineBottom) {
      lineCount += 1;
      currentLineBottom = rect.y + rect.height;
    } else {
      currentLineBottom = Math.max(currentLineBottom, rect.y + rect.height);
    }
  }
  return lineCount;
}

export function measureTextBox(input: TextBoxInput): TextBox | null {
  const inkBox = unionOf(input.lineRects);
  if (inkBox === null) {
    return null;
  }

  const lineCount = countLines(input.lineRects);
  const wrapsInsideContainer = lineCount > 1;
  const horizontal = wrapsInsideContainer ? input.containerContentBox : inkBox;
  const vertical = verticalExtent(input, inkBox, lineCount);

  return {
    box: { x: horizontal.x, width: horizontal.width, y: vertical.y, height: vertical.height },
    lineCount,
  };
}

function verticalExtent(
  input: TextBoxInput,
  inkBox: PageBox,
  lineCount: number,
): Pick<PageBox, "y" | "height"> {
  if (input.lineHeightInPixels === null) {
    return inkBox;
  }

  const firstLineRect = input.lineRects.reduce((highest, rect) =>
    rect.y < highest.y ? rect : highest,
  );
  const halfLeading = (input.lineHeightInPixels - firstLineRect.height) / 2;
  return {
    y: firstLineRect.y - halfLeading,
    height: lineCount * input.lineHeightInPixels,
  };
}
