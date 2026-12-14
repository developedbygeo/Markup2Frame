import type { AutoLayout } from "@markup2frame/schema/types";
import type { BoxSize, FlexContainerStyle, PageBox } from "../types/index.ts";

const BLOCK_FLOW_DISPLAYS = new Set(["block", "flow-root", "list-item"]);
const EDGE_TOLERANCE = 1;

type HorizontalPlacement = Pick<AutoLayout, "counterAlign"> & { left: number; right: number };

export function mapBlockFlow(
  style: FlexContainerStyle,
  frameSize: BoxSize,
  stackedBoxes: PageBox[],
): AutoLayout | null {
  const firstBox = stackedBoxes[0];
  const lastBox = stackedBoxes.at(-1);
  if (!BLOCK_FLOW_DISPLAYS.has(style.display) || firstBox === undefined || lastBox === undefined) {
    return null;
  }

  const gap = sharedGap(stackedBoxes);
  const horizontal = horizontalPlacement(style, frameSize, stackedBoxes);
  const paddingTop = firstBox.y - style.border.top;
  if (gap === null || horizontal === null || paddingTop < -EDGE_TOLERANCE) {
    return null;
  }

  const spaceBelow = frameSize.height - style.border.bottom - (lastBox.y + lastBox.height);
  return {
    mode: "VERTICAL",
    gap,
    padding: [Math.max(0, paddingTop), horizontal.right, Math.max(0, spaceBelow), horizontal.left],
    primaryAlign: "MIN",
    counterAlign: horizontal.counterAlign,
  };
}

function sharedGap(stackedBoxes: PageBox[]): number | null {
  const gaps = stackedBoxes
    .slice(1)
    .map((box, index) => box.y - bottomOf(stackedBoxes[index] ?? box));
  const firstGap = gaps[0] ?? 0;
  const isConsistent = gaps.every((gap) => Math.abs(gap - firstGap) <= EDGE_TOLERANCE);
  return isConsistent && firstGap >= 0 ? firstGap : null;
}

function bottomOf(box: PageBox): number {
  return box.y + box.height;
}

function horizontalPlacement(
  style: FlexContainerStyle,
  frameSize: BoxSize,
  stackedBoxes: PageBox[],
): HorizontalPlacement | null {
  const contentLeft = style.border.left + style.padding.left;
  const contentRight = frameSize.width - style.border.right - style.padding.right;
  const cssPadding = { left: style.padding.left, right: style.padding.right };

  if (stackedBoxes.every((box) => isClose(box.x, contentLeft))) {
    return { counterAlign: "MIN", ...cssPadding };
  }
  const contentCenter = (contentLeft + contentRight) / 2;
  if (stackedBoxes.every((box) => isClose(box.x + box.width / 2, contentCenter))) {
    return { counterAlign: "CENTER", ...cssPadding };
  }

  const sharedLeft = Math.min(...stackedBoxes.map((box) => box.x));
  const startsAfterBorder = sharedLeft >= style.border.left - EDGE_TOLERANCE;
  if (startsAfterBorder && stackedBoxes.every((box) => isClose(box.x, sharedLeft))) {
    return {
      counterAlign: "MIN",
      left: Math.max(0, sharedLeft - style.border.left),
      right: cssPadding.right,
    };
  }
  return null;
}

function isClose(first: number, second: number): boolean {
  return Math.abs(first - second) <= EDGE_TOLERANCE;
}
