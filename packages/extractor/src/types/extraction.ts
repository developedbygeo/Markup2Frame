import type { AssetId, DesignTree, FontRef, TextRun, Warning } from "@markup2frame/schema/types";
import type { FlexItemHint } from "./layout.ts";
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

export interface ExtractionContext {
  nextNodeId: () => string;
  registerImage: RegisterImage;
  warnUnsupported: (nodeId: string, cssFeatures: string[]) => void;
  recordFont: (font: TextRun["font"]) => void;
  isFontAvailable: FontAvailabilityCheck;
  warnings: Warning[];
  pendingImages: PendingImage[];
  fonts: FontRef[];
  flexItemHints: Map<string, FlexItemHint>;
}

export interface SettleOutcome {
  timedOut: boolean;
}
