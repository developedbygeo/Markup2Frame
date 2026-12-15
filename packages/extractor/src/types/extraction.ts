import type { AssetId, DesignTree, FontRef, TextRun, Warning } from "@markup2frame/schema/types";
import type { LayoutItemHint } from "./layout.ts";
import type { RegisterImage } from "./styles.ts";
import type { FontAvailabilityCheck } from "./text.ts";

export interface PendingImage {
  assetId: AssetId;
  url: string;
}

export interface ExtractionResult {
  tree: DesignTree;
  pendingImages: PendingImage[];
}

export interface ExtractionOptions {
  smartLayout: boolean;
}

export interface ExtractionContext {
  options: ExtractionOptions;
  nextNodeId: () => string;
  registerImage: RegisterImage;
  warnUnsupported: (nodeId: string, cssFeatures: string[]) => void;
  warnGridFallback: (nodeId: string, reason: string) => void;
  recordFont: (font: TextRun["font"]) => void;
  isFontAvailable: FontAvailabilityCheck;
  warnings: Warning[];
  pendingImages: PendingImage[];
  fonts: FontRef[];
  layoutItemHints: Map<string, LayoutItemHint>;
  rotations: Map<Element, number>;
}

export interface SettleOutcome {
  timedOut: boolean;
}
