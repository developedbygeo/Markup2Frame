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

export interface AutoLayoutSpec {
  mode: "HORIZONTAL" | "VERTICAL";
  wraps: boolean;
  itemSpacing: number;
  counterAxisSpacing: number | null;
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
  primaryAxisAlignItems: "MIN" | "CENTER" | "MAX" | "SPACE_BETWEEN";
  counterAxisAlignItems: "MIN" | "CENTER" | "MAX" | "BASELINE";
  hugsPrimaryAxis: boolean;
  hugsCounterAxis: boolean;
}

export interface ShapeSpec extends LayerSpec {
  fills: Paint[];
  stroke: StrokeSpec | null;
  corners: CornerSpec | null;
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
  ranges: TextRangeSpec[];
}

export interface SvgSpec extends LayerSpec {
  markup: string;
}

export type ChildPlacement =
  | { kind: "absolute"; x: number; y: number; isInsideAutoLayout: boolean }
  | { kind: "flow"; fillsHorizontally: boolean; fillsVertically: boolean; grows: boolean };
