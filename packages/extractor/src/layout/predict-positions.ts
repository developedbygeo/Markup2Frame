import type { AutoLayout } from "@markup2frame/schema/types";
import type { AxisBox, AxisPoint } from "../types/index.ts";

const WRAP_TOLERANCE = 0.01;

export function predictPositions(
  children: AxisBox[],
  content: AxisBox,
  layout: AutoLayout,
): AxisPoint[] {
  if (layout.wrap !== true) {
    return predictLine(children, content, layout);
  }

  const positions: AxisPoint[] = [];
  let lineCounterStart = content.counterStart;
  for (const line of splitIntoLines(children, content.primarySize, layout.gap)) {
    const lineCounterSize = Math.max(...line.map((child) => child.counterSize));
    const lineArea: AxisBox = {
      ...content,
      counterStart: lineCounterStart,
      counterSize: lineCounterSize,
    };
    positions.push(...predictLine(line, lineArea, layout));
    lineCounterStart += lineCounterSize + (layout.counterGap ?? 0);
  }
  return positions;
}

function splitIntoLines(children: AxisBox[], availableSize: number, gap: number): AxisBox[][] {
  const lines: AxisBox[][] = [];
  let currentLine: AxisBox[] = [];
  let usedSize = 0;

  for (const child of children) {
    const sizeWithChild =
      currentLine.length === 0 ? child.primarySize : usedSize + gap + child.primarySize;
    const overflowsLine = currentLine.length > 0 && sizeWithChild > availableSize + WRAP_TOLERANCE;
    if (overflowsLine) {
      lines.push(currentLine);
      currentLine = [child];
      usedSize = child.primarySize;
    } else {
      currentLine.push(child);
      usedSize = sizeWithChild;
    }
  }
  if (currentLine.length > 0) {
    lines.push(currentLine);
  }
  return lines;
}

function predictLine(line: AxisBox[], area: AxisBox, layout: AutoLayout): AxisPoint[] {
  const gapCount = Math.max(0, line.length - 1);
  const childrenSize = line.reduce((total, child) => total + child.primarySize, 0);
  const freeSpace = area.primarySize - childrenSize - layout.gap * gapCount;

  const spreadsChildren = layout.primaryAlign === "SPACE_BETWEEN" && gapCount > 0;
  const spacing = spreadsChildren ? layout.gap + freeSpace / gapCount : layout.gap;

  let primaryCursor = area.primaryStart + leadingSpace(layout.primaryAlign, freeSpace);
  return line.map((child) => {
    const position: AxisPoint = {
      primary: primaryCursor,
      counter: counterPosition(child, area, layout.counterAlign),
    };
    primaryCursor += child.primarySize + spacing;
    return position;
  });
}

function leadingSpace(primaryAlign: AutoLayout["primaryAlign"], freeSpace: number): number {
  if (primaryAlign === "CENTER") {
    return freeSpace / 2;
  }
  return primaryAlign === "MAX" ? freeSpace : 0;
}

function counterPosition(
  child: AxisBox,
  area: AxisBox,
  counterAlign: AutoLayout["counterAlign"],
): number {
  const freeSpace = area.counterSize - child.counterSize;
  switch (counterAlign) {
    case "MIN":
      return area.counterStart;
    case "CENTER":
      return area.counterStart + freeSpace / 2;
    case "MAX":
      return area.counterStart + freeSpace;
    case "BASELINE":
      return child.counterStart;
  }
}
