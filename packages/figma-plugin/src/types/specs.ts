export interface LayerSpec {
  name: string;
  width: number;
  height: number;
  opacity: number | null;
  blendMode: BlendMode | null;
  isVisible: boolean;
  effects: Effect[];
}

export interface CornerSpec {
  topLeft: number;
  topRight: number;
  bottomRight: number;
  bottomLeft: number;
}

export interface StrokeSpec {
  paints: Paint[];
  top: number;
  right: number;
  bottom: number;
  left: number;
  align: "INSIDE" | "CENTER" | "OUTSIDE";
  dashPattern: number[];
}

export interface PaddingSpec {
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
}

export interface FlowLayoutSpec extends PaddingSpec {
  mode: "HORIZONTAL" | "VERTICAL";
  wraps: boolean;
  itemSpacing: number;
  counterAxisSpacing: number | null;
  primaryAxisAlignItems: "MIN" | "CENTER" | "MAX" | "SPACE_BETWEEN";
  counterAxisAlignItems: "MIN" | "CENTER" | "MAX" | "BASELINE";
  hugsPrimaryAxis: boolean;
  hugsCounterAxis: boolean;
}

export type GridTrackSpec =
  { type: "FIXED"; size: number } | { type: "FLEX"; share: number } | { type: "HUG" };

export interface GridLayoutSpec extends PaddingSpec {
  mode: "GRID";
  columns: GridTrackSpec[];
  rows: GridTrackSpec[];
  columnGap: number;
  rowGap: number;
}

export type AutoLayoutSpec = FlowLayoutSpec | GridLayoutSpec;

export interface NumberBinding {
  field: VariableBindableNodeField;
  variableId: string;
}

export type VariableSpec =
  { name: string; type: "COLOR"; value: RGBA } | { name: string; type: "FLOAT"; value: number };

export interface ShapeSpec extends LayerSpec {
  fills: Paint[];
  stroke: StrokeSpec | null;
  corners: CornerSpec | null;
  numberBindings: NumberBinding[];
}

export interface FrameSpec extends ShapeSpec {
  clipsContent: boolean;
  autoLayout: AutoLayoutSpec | null;
}

export type RectangleSpec = ShapeSpec;

export interface TextRangeSpec {
  start: number;
  end: number;
  fontName: FontName;
  fontSize: number;
  fills: Paint[];
  lineHeight: LineHeight;
  letterSpacing: LetterSpacing;
  decoration: TextDecoration;
  textCase: TextCase;
  hyperlink: string | null;
}

export interface TextSpec extends LayerSpec {
  characters: string;
  autoResize: "NONE" | "WIDTH_AND_HEIGHT" | "HEIGHT";
  alignHorizontal: "LEFT" | "CENTER" | "RIGHT" | "JUSTIFIED";
  alignVertical: "TOP" | "CENTER" | "BOTTOM";
  maxLines: number | null;
  endsWithEllipsis: boolean;
  ranges: TextRangeSpec[];
}

export interface SvgSpec extends LayerSpec {
  markup: string;
}

export type ChildPlacement =
  | {
      kind: "absolute";
      x: number;
      y: number;
      isInsideAutoLayout: boolean;
      transform: Transform | null;
    }
  | {
      kind: "flow";
      fillsHorizontally: boolean;
      fillsVertically: boolean;
      grows: boolean;
      rotation: number;
    }
  | {
      kind: "grid";
      row: number;
      column: number;
      rowSpan: number;
      columnSpan: number;
      horizontalAlign: "MIN" | "CENTER" | "MAX";
      verticalAlign: "MIN" | "CENTER" | "MAX";
      rotation: number;
      fillsHorizontally: boolean;
      fillsVertically: boolean;
    };
