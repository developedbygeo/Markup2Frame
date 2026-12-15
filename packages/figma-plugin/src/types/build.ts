import type { RGBA, TextRun } from "@markup2frame/schema/types";
import type {
  ChildPlacement,
  FrameSpec,
  RectangleSpec,
  SvgSpec,
  TextSpec,
  VariableSpec,
} from "./specs.ts";

export type LayerPath = readonly number[];

export interface FigmaApi<Layer> {
  listFonts: () => Promise<FontName[]>;
  loadFont: (font: FontName) => Promise<void>;
  createImage: (bytes: Uint8Array) => string;
  createFrame: (spec: FrameSpec) => Layer;
  createRectangle: (spec: RectangleSpec) => Layer;
  createText: (spec: TextSpec) => Layer;
  createSvg: (spec: SvgSpec) => Layer;
  appendChild: (parent: Layer, child: Layer, placement: ChildPlacement) => void;
  createVariables: (variables: VariableSpec[]) => Promise<string[]>;
  createComponent: (frame: Layer) => Layer;
  createInstance: (component: Layer) => Layer;
  overrideText: (instance: Layer, path: LayerPath, spec: TextSpec) => void;
  overrideFills: (instance: Layer, path: LayerPath, fills: Paint[]) => void;
  pause: () => Promise<void>;
}

export interface FigmaAdapter extends FigmaApi<SceneNode> {
  createdNodes: SceneNode[];
}

export interface BuildWarning {
  code: string;
  message: string;
  nodeId: string | null;
}

export interface BuildProgress {
  builtNodes: number;
  totalNodes: number;
}

export type RootPlacement = "VIEWPORT_CENTER" | "BESIDE_SELECTION";

export interface BuildPreferences {
  createsComponents: boolean;
  createsVariables: boolean;
  replacesPreviousImport: boolean;
  rootPlacement: RootPlacement;
}

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Box extends Point, Size {}

export type PlacementAnchor = { kind: "CENTER"; center: Point } | { kind: "BESIDE"; bounds: Box };

export interface FailedLayer {
  id: string;
  name: string;
}

export interface BuildOptions {
  preferences: BuildPreferences;
  imageBytesByAssetId: ReadonlyMap<string, Uint8Array>;
  onProgress: (progress: BuildProgress) => void;
}

export interface BuildResult<Layer> {
  roots: Layer[];
  components: Layer[];
  variableCount: number;
  nodeCount: number;
  warnings: BuildWarning[];
}

export type RequestedFont = TextRun["font"];

export interface FontResolution {
  font: FontName;
  isSubstitute: boolean;
}

export interface FontPlan {
  fontsToLoad: FontName[];
  warnings: BuildWarning[];
  resolve: (requested: RequestedFont) => FontName;
}

export interface StyleTraits {
  weight: number;
  isItalic: boolean;
}

export type NumberPurpose = "SPACING" | "RADIUS";

export interface VariableLookup {
  colorVariableId: (color: RGBA) => string | null;
  numberVariableId: (value: number, purpose: NumberPurpose) => string | null;
}

export interface RepeatPlan {
  groupKeyByNodeId: ReadonlyMap<string, string>;
}

export interface BuildContext {
  variables: VariableLookup;
  imageHashByAssetId: ReadonlyMap<string, string>;
  resolveFont: (requested: RequestedFont) => FontName;
  warn: (warning: BuildWarning) => void;
}
