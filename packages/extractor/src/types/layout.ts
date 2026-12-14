import type { AutoLayout, GridCell, Sizing } from "@markup2frame/schema/types";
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

export interface GridContainerStyle {
  columnSizes: number[];
  rowSizes: number[];
  columnTemplate: string | null;
  rowTemplate: string | null;
  columnGap: number;
  rowGap: number;
  justifyItems: string;
  alignItems: string;
  alignContent: string;
  padding: EdgeInsets;
  border: EdgeInsets;
}

export type SpecifiedSize = "AUTO" | "FULL" | "OTHER" | "UNKNOWN";

export interface SpecifiedSizes {
  width: SpecifiedSize;
  height: SpecifiedSize;
}

export interface LayoutItemHint {
  isOutOfFlow: boolean;
  flexGrow: number;
  alignSelf: string;
  justifySelf: string;
  paintLayer: number;
  specifiedSizes: SpecifiedSizes;
}

export interface FillableAxes {
  horizontal: boolean;
  vertical: boolean;
}

export interface LayoutChild {
  id: string;
  box: PageBox;
  hint: LayoutItemHint;
  fillableAxes: FillableAxes;
}

export interface AutoLayoutInput {
  frameSize: BoxSize;
  ownSizes: SpecifiedSizes;
  style: FlexContainerStyle;
  children: LayoutChild[];
  stacksBlockFlow: boolean;
}

export interface GridLayoutInput {
  frameSize: BoxSize;
  ownSizes: SpecifiedSizes;
  style: GridContainerStyle;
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

export interface TrackEdges {
  start: number;
  end: number;
}

export interface TrackSpan {
  index: number;
  span: number;
}

export type CellAlign = NonNullable<GridCell["horizontalAlign"]>;

export interface TrackPlacement extends TrackSpan {
  align: CellAlign;
}

export interface ChildPlacement {
  id: string;
  isOutOfFlow: boolean;
  fillsHorizontally: boolean;
  fillsVertically: boolean;
  grows: boolean;
  gridCell?: GridCell;
}

export interface AutoLayoutPlan {
  layout: AutoLayout;
  sizing: Sizing;
  placements: ChildPlacement[];
}

export type GridLayoutOutcome = { plan: AutoLayoutPlan } | { fallbackReason: string };
