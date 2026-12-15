import type { AssetId, TextRun } from "@markup2frame/schema/types";
import { createFontAvailabilityCheck } from "./dom/font-availability.ts";
import type { ExtractionContext, ExtractionOptions } from "./types/index.ts";

export function createExtractionContext(options: ExtractionOptions): ExtractionContext {
  const context: ExtractionContext = {
    options,
    warnings: [],
    pendingImages: [],
    fonts: [],
    layoutItemHints: new Map(),
    rotations: new Map(),
    nextNodeId,
    registerImage,
    warnUnsupported,
    warnGridFallback,
    recordFont,
    isFontAvailable: createFontAvailabilityCheck(),
  };
  let createdNodeCount = 0;

  function nextNodeId(): string {
    createdNodeCount += 1;
    return `n${createdNodeCount}`;
  }

  function registerImage(url: string): AssetId {
    const alreadyRegistered = context.pendingImages.find((image) => image.url === url);
    if (alreadyRegistered !== undefined) {
      return alreadyRegistered.assetId;
    }

    const assetId = `pending:${context.pendingImages.length + 1}`;
    context.pendingImages.push({ assetId, url });
    return assetId;
  }

  function warnUnsupported(nodeId: string, cssFeatures: string[]): void {
    for (const cssFeature of cssFeatures) {
      context.warnings.push({ code: "UNSUPPORTED_CSS", message: cssFeature, nodeId });
    }
  }

  function warnGridFallback(nodeId: string, reason: string): void {
    context.warnings.push({
      code: "GRID_FALLBACK_ABSOLUTE",
      message: `This grid keeps fixed positions because ${reason}.`,
      nodeId,
    });
  }

  function recordFont(font: TextRun["font"]): void {
    const alreadyRecorded = context.fonts.find(
      (recorded) => recorded.family === font.family && recorded.style === font.style,
    );
    if (alreadyRecorded === undefined) {
      context.fonts.push({
        family: font.family,
        style: font.style,
        weight: font.weight,
        usedBy: 1,
      });
    } else {
      alreadyRecorded.usedBy += 1;
    }
  }

  return context;
}
