import type { Asset, AssetId, DesignTree } from "@markup2frame/schema/types";
import type { ExtractionResult } from "../types/index.ts";

const SHA256_HEX_LENGTH = 64;
const PLACEHOLDER_ASSET: Asset = { mime: "image/png", width: 1, height: 1 };

export function resolvePendingImages(result: ExtractionResult): DesignTree {
  let serializedTree = JSON.stringify(result.tree);
  const assets: Record<AssetId, Asset> = {};

  result.pendingImages.forEach((pendingImage, index) => {
    const digest = String(index + 1).padStart(SHA256_HEX_LENGTH, "0");
    const resolvedAssetId = `sha256:${digest}`;
    serializedTree = serializedTree.replaceAll(`"${pendingImage.assetId}"`, `"${resolvedAssetId}"`);
    assets[resolvedAssetId] = PLACEHOLDER_ASSET;
  });

  const tree = JSON.parse(serializedTree) as DesignTree;
  return { ...tree, assets };
}
