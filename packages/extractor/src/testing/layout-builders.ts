import type {
  FillableAxes,
  FlexContainerStyle,
  GridContainerStyle,
  LayoutItemHint,
  LayoutChild,
  PageBox,
} from "../types/index.ts";

const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };
const BOTH_AXES: FillableAxes = { horizontal: true, vertical: true };

export function flexContainer(overrides: Partial<FlexContainerStyle> = {}): FlexContainerStyle {
  return {
    display: "flex",
    flexDirection: "row",
    flexWrap: "nowrap",
    justifyContent: "normal",
    alignItems: "normal",
    rowGap: 0,
    columnGap: 0,
    padding: NO_INSETS,
    border: NO_INSETS,
    ...overrides,
  };
}

export function gridContainer(overrides: Partial<GridContainerStyle> = {}): GridContainerStyle {
  return {
    columnSizes: [],
    rowSizes: [],
    columnTemplate: null,
    rowTemplate: null,
    columnGap: 0,
    rowGap: 0,
    justifyItems: "normal",
    alignItems: "normal",
    alignContent: "normal",
    padding: NO_INSETS,
    border: NO_INSETS,
    ...overrides,
  };
}

export function layoutChild(
  id: string,
  box: PageBox,
  hint: Partial<LayoutItemHint> = {},
  fillableAxes: FillableAxes = BOTH_AXES,
): LayoutChild {
  return {
    id,
    box,
    hint: {
      isOutOfFlow: false,
      flexGrow: 0,
      alignSelf: "auto",
      justifySelf: "auto",
      paintLayer: 0,
      specifiedSizes: { width: "AUTO", height: "AUTO" },
      ...hint,
    },
    fillableAxes,
  };
}

export function box(x: number, y: number, width: number, height: number): PageBox {
  return { x, y, width, height };
}
