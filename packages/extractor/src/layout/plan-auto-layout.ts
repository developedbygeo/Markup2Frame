import type { AutoLayout, Sizing } from "@markup2frame/schema/types";
import type {
  AutoLayoutInput,
  AutoLayoutPlan,
  AxisBox,
  ChildPlacement,
  LayoutChild,
} from "../types/index.ts";
import { addInsets, contentAxisBox, distanceBetween, toAxisBox } from "./axes.ts";
import { mapFlexContainer, stretchesAcrossContainer } from "./flex-mapping.ts";
import { predictPositions } from "./predict-positions.ts";

const MAX_POSITION_DRIFT = 2;
const SIZE_TOLERANCE = 0.5;

interface FlowChild {
  child: LayoutChild;
  axisBox: AxisBox;
}

export function planAutoLayout(input: AutoLayoutInput): AutoLayoutPlan | null {
  const layout = mapFlexContainer(input.style);
  if (layout === null) {
    return null;
  }

  const isHorizontal = layout.mode === "HORIZONTAL";
  const insets = addInsets(input.style.border, input.style.padding);
  const content = contentAxisBox(input.frameSize, insets, isHorizontal);
  const flowChildren = input.children
    .filter((child) => !child.hint.isOutOfFlow)
    .map((child): FlowChild => ({ child, axisBox: toAxisBox(child.box, isHorizontal) }));

  if (flowChildren.length === 0 || !matchesBrowserLayout(flowChildren, content, layout)) {
    return null;
  }

  const placements = input.children.map((child) =>
    placeChild(child, flowChildren, content, layout, input.style.alignItems),
  );
  return {
    layout,
    sizing: frameSizing(flowChildren, placements, content, layout),
    placements,
  };
}

function matchesBrowserLayout(
  flowChildren: FlowChild[],
  content: AxisBox,
  layout: AutoLayout,
): boolean {
  const axisBoxes = flowChildren.map((flowChild) => flowChild.axisBox);
  const predictedPositions = predictPositions(axisBoxes, content, layout);

  return axisBoxes.every((axisBox, index) => {
    const predicted = predictedPositions[index];
    const measured = { primary: axisBox.primaryStart, counter: axisBox.counterStart };
    return predicted !== undefined && distanceBetween(predicted, measured) <= MAX_POSITION_DRIFT;
  });
}

function placeChild(
  child: LayoutChild,
  flowChildren: FlowChild[],
  content: AxisBox,
  layout: AutoLayout,
  alignItems: string,
): ChildPlacement {
  const flowChild = flowChildren.find((candidate) => candidate.child.id === child.id);
  if (flowChild === undefined || layout.wrap === true) {
    return {
      id: child.id,
      isOutOfFlow: flowChild === undefined,
      fillsPrimary: false,
      fillsCounter: false,
    };
  }

  const isHorizontal = layout.mode === "HORIZONTAL";
  const canFillPrimary = isHorizontal ? child.fillableAxes.horizontal : child.fillableAxes.vertical;
  const canFillCounter = isHorizontal ? child.fillableAxes.vertical : child.fillableAxes.horizontal;

  const stretches = stretchesAcrossContainer(child.hint.alignSelf, alignItems);
  const spansContent = isSameSize(flowChild.axisBox.counterSize, content.counterSize);
  return {
    id: child.id,
    isOutOfFlow: false,
    fillsPrimary: canFillPrimary && growsLikeFigmaFill(flowChild, flowChildren),
    fillsCounter: canFillCounter && stretches && spansContent,
  };
}

function growsLikeFigmaFill(flowChild: FlowChild, flowChildren: FlowChild[]): boolean {
  if (flowChild.child.hint.flexGrow <= 0) {
    return false;
  }
  const growingChildren = flowChildren.filter((candidate) => candidate.child.hint.flexGrow > 0);
  return growingChildren.every((candidate) =>
    isSameSize(candidate.axisBox.primarySize, flowChild.axisBox.primarySize),
  );
}

function frameSizing(
  flowChildren: FlowChild[],
  placements: ChildPlacement[],
  content: AxisBox,
  layout: AutoLayout,
): Sizing {
  const axisBoxes = flowChildren.map((flowChild) => flowChild.axisBox);
  const gapsSize = layout.gap * (axisBoxes.length - 1);
  const childrenPrimarySize = axisBoxes.reduce((total, box) => total + box.primarySize, 0);
  const tallestCounterSize = Math.max(...axisBoxes.map((box) => box.counterSize));

  const isSingleLine = layout.wrap !== true;
  const hugsPrimary =
    isSingleLine &&
    layout.primaryAlign !== "SPACE_BETWEEN" &&
    !placements.some((placement) => placement.fillsPrimary) &&
    isSameSize(childrenPrimarySize + gapsSize, content.primarySize);
  const hugsCounter =
    isSingleLine &&
    !placements.some((placement) => placement.fillsCounter) &&
    isSameSize(tallestCounterSize, content.counterSize);

  const primary = hugsPrimary ? "HUG" : "FIXED";
  const counter = hugsCounter ? "HUG" : "FIXED";
  return layout.mode === "HORIZONTAL" ? { h: primary, v: counter } : { h: counter, v: primary };
}

function isSameSize(first: number, second: number): boolean {
  return Math.abs(first - second) <= SIZE_TOLERANCE;
}
