import type { AutoLayout, FrameNode, GridTrack } from "@markup2frame/schema/types";
import type {
  AutoLayoutSpec,
  BuildContext,
  FlowLayoutSpec,
  FrameSpec,
  GridLayoutSpec,
  GridTrackSpec,
  PaddingSpec,
} from "../types/index.ts";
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
  if (layout.mode !== "GRID") {
    return toFlowLayoutSpec(node, layout, layout.mode);
  }
  if (layout.grid === undefined) {
    context.warn({
      code: "GRID_FALLBACK_ABSOLUTE",
      message: "This grid lists no rows or columns, so its children keep fixed positions.",
      nodeId: node.id,
    });
    return null;
  }
  return toGridLayoutSpec(layout, layout.grid);
}

function toGridLayoutSpec(
  layout: AutoLayout,
  grid: NonNullable<AutoLayout["grid"]>,
): GridLayoutSpec {
  return {
    mode: "GRID",
    columns: grid.columns.map(toGridTrackSpec),
    rows: grid.rows.map(toGridTrackSpec),
    columnGap: layout.gap,
    rowGap: layout.counterGap ?? layout.gap,
    ...toPaddingSpec(layout),
  };
}

function toGridTrackSpec(track: GridTrack): GridTrackSpec {
  switch (track.type) {
    case "FIXED":
      return { type: "FIXED", size: track.value };
    case "FLEX":
      return { type: "FLEX", share: track.value };
    case "HUG":
      return { type: "HUG" };
  }
}

function toFlowLayoutSpec(
  node: FrameNode,
  layout: AutoLayout,
  mode: FlowLayoutSpec["mode"],
): FlowLayoutSpec {
  const isHorizontal = mode === "HORIZONTAL";
  const hugsHorizontally = node.sizing?.h === "HUG";
  const hugsVertically = node.sizing?.v === "HUG";

  return {
    mode,
    wraps: layout.wrap ?? false,
    itemSpacing: layout.gap,
    counterAxisSpacing: layout.counterGap ?? null,
    ...toPaddingSpec(layout),
    primaryAxisAlignItems: layout.primaryAlign,
    counterAxisAlignItems:
      isHorizontal || layout.counterAlign !== "BASELINE" ? layout.counterAlign : "MIN",
    hugsPrimaryAxis: isHorizontal ? hugsHorizontally : hugsVertically,
    hugsCounterAxis: isHorizontal ? hugsVertically : hugsHorizontally,
  };
}

function toPaddingSpec(layout: AutoLayout): PaddingSpec {
  const [paddingTop, paddingRight, paddingBottom, paddingLeft] = layout.padding;
  return { paddingTop, paddingRight, paddingBottom, paddingLeft };
}
