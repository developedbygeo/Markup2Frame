import type { FrameNode, Node, Paint, TextNode } from "@markup2frame/schema/types";
import type { LayerPath } from "../../types/index.ts";

export type InstanceOverride =
  | { kind: "text"; path: LayerPath; node: TextNode }
  | { kind: "fills"; path: LayerPath; node: FrameNode | Extract<Node, { type: "RECT" }> };

export function overridesFor(source: FrameNode, occurrence: FrameNode): InstanceOverride[] {
  const overrides: InstanceOverride[] = [];
  collectOverrides(source, occurrence, [], overrides);
  return overrides;
}

function collectOverrides(
  source: Node,
  occurrence: Node,
  path: LayerPath,
  overrides: InstanceOverride[],
): void {
  if (source.type === "TEXT" && occurrence.type === "TEXT") {
    if (showsOtherText(source, occurrence)) {
      overrides.push({ kind: "text", path, node: occurrence });
    }
    return;
  }
  if (source.type === "RECT" && occurrence.type === "RECT") {
    if (showsOtherImages(source.fills, occurrence.fills)) {
      overrides.push({ kind: "fills", path, node: occurrence });
    }
    return;
  }
  if (source.type !== "FRAME" || occurrence.type !== "FRAME") {
    return;
  }

  if (showsOtherImages(source.fills, occurrence.fills)) {
    overrides.push({ kind: "fills", path, node: occurrence });
  }
  occurrence.children.forEach((child, index) => {
    const sourceChild = source.children[index];
    if (sourceChild !== undefined) {
      collectOverrides(sourceChild, child, [...path, index], overrides);
    }
  });
}

function showsOtherText(source: TextNode, occurrence: TextNode): boolean {
  const linksOf = (text: TextNode): (string | undefined)[] => text.runs.map((run) => run.link);
  return (
    source.characters !== occurrence.characters ||
    JSON.stringify(linksOf(source)) !== JSON.stringify(linksOf(occurrence))
  );
}

function showsOtherImages(sourceFills: Paint[], occurrenceFills: Paint[]): boolean {
  const assetsOf = (fills: Paint[]): string[] =>
    fills.flatMap((fill) => (fill.type === "IMAGE" ? [fill.assetId] : []));
  return assetsOf(sourceFills).join() !== assetsOf(occurrenceFills).join();
}
