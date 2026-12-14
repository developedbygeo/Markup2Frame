import type { AutoLayout, Sizing } from "@markup2frame/schema/types";
import type { EdgeInsets, PageBox } from "./geometry.ts";
import type { BoxSize } from "./styles.ts";

export interface FlexContainerStyle {
  display: string;
  flexDirection: string;
  flexWrap: string;
  justifyContent: string;
  alignItems: string;
  rowGap: number;
  columnGap: number;
  padding: EdgeInsets;
  border: EdgeInsets;
}

export interface FlexItemHint {
  isOutOfFlow: boolean;
  flexGrow: number;
  alignSelf: string;
  paintLayer: number;
}

export interface FillableAxes {
  horizontal: boolean;
  vertical: boolean;
}

export interface LayoutChild {
  id: string;
  box: PageBox;
  hint: FlexItemHint;
  fillableAxes: FillableAxes;
}

export interface AutoLayoutInput {
  frameSize: BoxSize;
  style: FlexContainerStyle;
  children: LayoutChild[];
}

export interface AxisPoint {
  primary: number;
  counter: number;
}

export interface AxisBox {
  primaryStart: number;
  primarySize: number;
  counterStart: number;
  counterSize: number;
}

export interface ChildPlacement {
  id: string;
  isOutOfFlow: boolean;
  fillsPrimary: boolean;
  fillsCounter: boolean;
}

export interface AutoLayoutPlan {
  layout: AutoLayout;
  sizing: Sizing;
  placements: ChildPlacement[];
}
