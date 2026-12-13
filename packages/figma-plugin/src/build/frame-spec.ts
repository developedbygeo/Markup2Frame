import type { AutoLayout, FrameNode } from "@markup2frame/schema/types";
import type { AutoLayoutSpec, BuildContext, FrameSpec } from "../types/index.ts";
import { toShapeSpec } from "./shape-spec.ts";

export function toFrameSpec(node: FrameNode, context: BuildContext): FrameSpec {
  return {
    ...toShapeSpec(node, context),
    clipsContent: node.clipsContent ?? false,
    autoLayout: toAutoLayoutSpec(node, context),
  };
}

function toAutoLayoutSpec(node: FrameNode, context: BuildContext): AutoLayoutSpec | null {
  const layout = node.layout;
  if (layout === undefined) {
    return null;
  }
  if (layout.mode === "GRID") {
    context.warn({
      code: "UNSUPPORTED_CSS",
      message: "Grid layout is not built yet, so this frame keeps fixed positions.",
      nodeId: node.id,
    });
    return null;
  }

  const [paddingTop, paddingRight, paddingBottom, paddingLeft] = layout.padding;
  const isHorizontal = layout.mode === "HORIZONTAL";
  const hugsHorizontally = node.sizing?.h === "HUG";
  const hugsVertically = node.sizing?.v === "HUG";

  return {
    mode: layout.mode,
    wraps: layout.wrap ?? false,
    itemSpacing: layout.gap,
    counterAxisSpacing: layout.counterGap ?? null,
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    primaryAxisAlignItems: layout.primaryAlign,
    counterAxisAlignItems: counterAlignment(layout),
    hugsPrimaryAxis: isHorizontal ? hugsHorizontally : hugsVertically,
    hugsCounterAxis: isHorizontal ? hugsVertically : hugsHorizontally,
  };
}

function counterAlignment(layout: AutoLayout): AutoLayoutSpec["counterAxisAlignItems"] {
  const baselineIsSupported = layout.mode === "HORIZONTAL";
  return layout.counterAlign === "BASELINE" && !baselineIsSupported ? "MIN" : layout.counterAlign;
}
