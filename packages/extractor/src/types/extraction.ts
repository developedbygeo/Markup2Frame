import type { AssetId, DesignTree, FontRef, TextRun, Warning } from "@markup2frame/schema/types";
import type { RegisterImage } from "./styles.ts";

export interface PendingImage {
  assetId: AssetId;
  url: string;
}

export interface ExtractionResult {
  tree: DesignTree;
  pendingImages: PendingImage[];
}

export interface ExtractionContext {
  nextNodeId: () => string;
  registerImage: RegisterImage;
  warnUnsupported: (nodeId: string, cssFeatures: string[]) => void;
  recordFont: (font: TextRun["font"]) => void;
  warnings: Warning[];
  pendingImages: PendingImage[];
  fonts: FontRef[];
}

export interface SettleOutcome {
  timedOut: boolean;
}
