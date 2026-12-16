export interface FigmaFrameLink {
  fileKey: string;
  nodeId: string;
}

export type FigmaImageSource =
  { kind: "link"; frame: FigmaFrameLink } | { kind: "file"; path: string };

export interface FidelityRequest {
  page: string;
  viewportWidth: number;
  figmaImage: FigmaImageSource;
  outputFolder: string | null;
}

export type ParsedArguments =
  { ok: true; request: FidelityRequest } | { ok: false; problem: string };

export interface PageLocation {
  name: string;
  filePath: string;
}

export interface RgbaImage {
  width: number;
  height: number;
  data: Uint8Array;
}

export interface ImageComparison {
  width: number;
  height: number;
  differentPixels: number;
  differentPercent: number;
  sizesMatch: boolean;
  difference: RgbaImage;
}
