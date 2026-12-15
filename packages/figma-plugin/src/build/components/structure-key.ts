import type { FrameNode, Node, Paint, TextRun } from "@markup2frame/schema/types";

type Placement = "COMPONENT_ROOT" | "IN_FLOW" | "BY_COORDINATES";

export function structureKeyOf(frame: FrameNode): string {
  return JSON.stringify(describe(frame, "COMPONENT_ROOT"));
}

function describe(node: Node, placement: Placement): unknown {
  const isPlacedByItsParent = placement !== "COMPONENT_ROOT";
  const common = {
    type: node.type,
    position: placement === "BY_COORDINATES" ? [Math.round(node.x), Math.round(node.y)] : null,
    width: keepsItsSize(node, "h") ? Math.round(node.width) : null,
    height: keepsItsSize(node, "v") ? Math.round(node.height) : null,
    rotation: node.rotation,
    opacity: node.opacity,
    visible: node.visible,
    blendMode: node.blendMode,
    effects: node.effects,
    sizing: isPlacedByItsParent ? node.sizing : null,
    layoutPositioning: isPlacedByItsParent ? node.layoutPositioning : null,
    layoutGrow: isPlacedByItsParent ? node.layoutGrow : null,
    gridCell: isPlacedByItsParent ? node.gridCell : null,
  };

  switch (node.type) {
    case "FRAME":
      return {
        ...common,
        fills: node.fills.map(withoutImageContent),
        strokes: node.strokes,
        radius: node.radius,
        clipsContent: node.clipsContent,
        layout: node.layout,
        children: node.children.map((child) => describe(child, placementIn(node, child))),
      };
    case "RECT":
      return {
        ...common,
        fills: node.fills.map(withoutImageContent),
        strokes: node.strokes,
        radius: node.radius,
      };
    case "TEXT":
      return {
        ...common,
        autoResize: node.autoResize,
        align: node.align,
        verticalAlign: node.verticalAlign,
        maxLines: node.maxLines,
        truncation: node.truncation,
        runStyles: node.runs.map(withoutTextContent),
      };
    case "SVG":
      return { ...common, markup: node.markup };
  }
}

function keepsItsSize(node: Node, axis: "h" | "v"): boolean {
  const sizing = node.sizing?.[axis];
  return node.type !== "TEXT" && sizing !== "HUG" && sizing !== "FILL";
}

function placementIn(parent: FrameNode, child: Node): Placement {
  const isLaidOutByParent = parent.layout !== undefined && child.layoutPositioning !== "ABSOLUTE";
  return isLaidOutByParent ? "IN_FLOW" : "BY_COORDINATES";
}

function withoutImageContent(paint: Paint): unknown {
  return paint.type === "IMAGE"
    ? { type: paint.type, scaleMode: paint.scaleMode, opacity: paint.opacity }
    : paint;
}

function withoutTextContent(run: TextRun): unknown {
  return {
    font: run.font,
    size: run.size,
    lineHeight: run.lineHeight,
    letterSpacing: run.letterSpacing,
    fills: run.fills,
    decoration: run.decoration,
    textCase: run.textCase,
  };
}
