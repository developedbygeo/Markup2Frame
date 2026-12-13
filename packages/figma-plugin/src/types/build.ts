import type { TextRun } from "@markup2frame/schema/types";
import type { ChildPlacement, FrameSpec, RectangleSpec, SvgSpec, TextSpec } from "./specs.ts";

export interface FigmaApi<Layer> {
  listFonts: () => Promise<FontName[]>;
  loadFont: (font: FontName) => Promise<void>;
  createImage: (bytes: Uint8Array) => string;
  createFrame: (spec: FrameSpec) => Layer;
  createRectangle: (spec: RectangleSpec) => Layer;
  createText: (spec: TextSpec) => Layer;
  createSvg: (spec: SvgSpec) => Layer;
  appendChild: (parent: Layer, child: Layer, placement: ChildPlacement) => void;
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

export interface BuildOptions {
  imageBytesByAssetId: ReadonlyMap<string, Uint8Array>;
  onProgress: (progress: BuildProgress) => void;
}

export interface BuildResult<Layer> {
  roots: Layer[];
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

export interface BuildContext {
  imageHashByAssetId: ReadonlyMap<string, string>;
  resolveFont: (requested: RequestedFont) => FontName;
  warn: (warning: BuildWarning) => void;
}
