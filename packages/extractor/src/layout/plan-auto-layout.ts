import type { AutoLayout, Sizing } from "@markup2frame/schema/types";
import type {
  AutoLayoutInput,
  AutoLayoutPlan,
  AxisBox,
  ChildPlacement,
  LayoutChild,
  SpecifiedSize,
} from "../types/index.ts";
import { addInsets, contentAxisBox, distanceBetween, toAxisBox } from "./axes.ts";
import { mapBlockFlow } from "./block-flow-mapping.ts";
import { mapFlexContainer, stretchesAcrossContainer } from "./flex-mapping.ts";
import { predictPositions } from "./predict-positions.ts";
import { isLeftToLayout } from "./specified-size.ts";

const MAX_POSITION_DRIFT = 2;
const SIZE_TOLERANCE = 0.5;

interface FlowChild {
  child: LayoutChild;
  axisBox: AxisBox;
  specifiedPrimarySize: SpecifiedSize;
  specifiedCounterSize: SpecifiedSize;
}

interface FlowLine {
  flowChildren: FlowChild[];
  content: AxisBox;
  layout: AutoLayout;
}

export function planAutoLayout(input: AutoLayoutInput): AutoLayoutPlan | null {
  const inFlowChildren = input.children.filter((child) => !child.hint.isOutOfFlow);
  const layout = mapFlexContainer(input.style) ?? mapStackedBlocks(input, inFlowChildren);
  if (layout === null || inFlowChildren.length === 0) {
    return null;
  }

  const isHorizontal = layout.mode === "HORIZONTAL";
  const [paddingTop, paddingRight, paddingBottom, paddingLeft] = layout.padding;
  const padding = {
    top: paddingTop,
    right: paddingRight,
    bottom: paddingBottom,
    left: paddingLeft,
  };
  const line: FlowLine = {
    layout,
    content: contentAxisBox(input.frameSize, addInsets(input.style.border, padding), isHorizontal),
    flowChildren: inFlowChildren.map((child) => toFlowChild(child, isHorizontal)),
  };
  if (!matchesBrowserLayout(line)) {
    return null;
  }

  const placements = input.children.map((child) => placeChild(child, line, input.style.alignItems));
  return { layout, sizing: frameSizing(line, placements, input), placements };
}

function mapStackedBlocks(
  input: AutoLayoutInput,
  inFlowChildren: LayoutChild[],
): AutoLayout | null {
  if (!input.stacksBlockFlow) {
    return null;
  }
  const stackedBoxes = inFlowChildren.map((child) => child.box);
  return mapBlockFlow(input.style, input.frameSize, stackedBoxes);
}

function toFlowChild(child: LayoutChild, isHorizontal: boolean): FlowChild {
  const { width, height } = child.hint.specifiedSizes;
  return {
    child,
    axisBox: toAxisBox(child.box, isHorizontal),
    specifiedPrimarySize: isHorizontal ? width : height,
    specifiedCounterSize: isHorizontal ? height : width,
  };
}

function matchesBrowserLayout({ flowChildren, content, layout }: FlowLine): boolean {
  const axisBoxes = flowChildren.map((flowChild) => flowChild.axisBox);
  const predictedPositions = predictPositions(axisBoxes, content, layout);

  return axisBoxes.every((axisBox, index) => {
    const predicted = predictedPositions[index];
    const measured = { primary: axisBox.primaryStart, counter: axisBox.counterStart };
    return predicted !== undefined && distanceBetween(predicted, measured) <= MAX_POSITION_DRIFT;
  });
}

function placeChild(child: LayoutChild, line: FlowLine, alignItems: string): ChildPlacement {
  const flowChild = line.flowChildren.find((candidate) => candidate.child.id === child.id);
  const isSingleLine = line.layout.wrap !== true;
  const isHorizontal = line.layout.mode === "HORIZONTAL";
  const { fillableAxes } = child;

  const fillsPrimary =
    flowChild !== undefined &&
    isSingleLine &&
    (isHorizontal ? fillableAxes.horizontal : fillableAxes.vertical) &&
    (growsLikeFigmaFill(flowChild, line) || takesTheRemainingSpace(flowChild, line));
  const fillsCounter =
    flowChild !== undefined &&
    isSingleLine &&
    (isHorizontal ? fillableAxes.vertical : fillableAxes.horizontal) &&
    isSameSize(flowChild.axisBox.counterSize, line.content.counterSize) &&
    (flowChild.specifiedCounterSize === "FULL" ||
      (isLeftToLayout(flowChild.specifiedCounterSize) &&
        stretchesAcrossContainer(child.hint.alignSelf, alignItems)));

  return {
    id: child.id,
    isOutOfFlow: flowChild === undefined,
    fillsHorizontally: isHorizontal ? fillsPrimary : fillsCounter,
    fillsVertically: isHorizontal ? fillsCounter : fillsPrimary,
    grows: fillsPrimary,
  };
}

function growsLikeFigmaFill(flowChild: FlowChild, { flowChildren }: FlowLine): boolean {
  if (flowChild.child.hint.flexGrow <= 0) {
    return false;
  }
  const growingChildren = flowChildren.filter((candidate) => candidate.child.hint.flexGrow > 0);
  return growingChildren.every((candidate) =>
    isSameSize(candidate.axisBox.primarySize, flowChild.axisBox.primarySize),
  );
}

function takesTheRemainingSpace(flowChild: FlowChild, line: FlowLine): boolean {
  const isOnlyChildThatFills = line.flowChildren.every(
    (candidate) =>
      candidate === flowChild ||
      (candidate.specifiedPrimarySize !== "FULL" && candidate.child.hint.flexGrow <= 0),
  );
  return (
    flowChild.specifiedPrimarySize === "FULL" &&
    isOnlyChildThatFills &&
    isSameSize(usedPrimarySize(line), line.content.primarySize)
  );
}

function usedPrimarySize({ flowChildren, layout }: FlowLine): number {
  const gapsSize = layout.gap * (flowChildren.length - 1);
  return flowChildren.reduce((total, { axisBox }) => total + axisBox.primarySize, gapsSize);
}

function frameSizing(line: FlowLine, placements: ChildPlacement[], input: AutoLayoutInput): Sizing {
  const { layout, content, flowChildren } = line;
  const isHorizontal = layout.mode === "HORIZONTAL";
  const tallestCounterSize = Math.max(...flowChildren.map(({ axisBox }) => axisBox.counterSize));
  const fillsPrimary = (placement: ChildPlacement): boolean =>
    isHorizontal ? placement.fillsHorizontally : placement.fillsVertically;
  const fillsCounter = (placement: ChildPlacement): boolean =>
    isHorizontal ? placement.fillsVertically : placement.fillsHorizontally;

  const isSingleLine = layout.wrap !== true;
  const hugsPrimary =
    isSingleLine &&
    layout.primaryAlign !== "SPACE_BETWEEN" &&
    isLeftToLayout(isHorizontal ? input.ownSizes.width : input.ownSizes.height) &&
    !placements.some(fillsPrimary) &&
    isSameSize(usedPrimarySize(line), content.primarySize);
  const hugsCounter =
    isSingleLine &&
    isLeftToLayout(isHorizontal ? input.ownSizes.height : input.ownSizes.width) &&
    !placements.some(fillsCounter) &&
    isSameSize(tallestCounterSize, content.counterSize);

  const primary = hugsPrimary ? "HUG" : "FIXED";
  const counter = hugsCounter ? "HUG" : "FIXED";
  return isHorizontal ? { h: primary, v: counter } : { h: counter, v: primary };
}

function isSameSize(first: number, second: number): boolean {
  return Math.abs(first - second) <= SIZE_TOLERANCE;
}
