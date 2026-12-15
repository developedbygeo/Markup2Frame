import type { FrameNode, Node, RectNode, Stroke } from "@markup2frame/schema/types";
import type { BuildContext, CornerSpec, LayerSpec, ShapeSpec, StrokeSpec } from "../types/index.ts";
import { toFigmaEffects, toFigmaPaints } from "./paints.ts";
import { bindNumbers } from "./variables/number-bindings.ts";

export function toLayerSpec(node: Node): LayerSpec {
  return {
    name: node.name,
    width: node.width,
    height: node.height,
    opacity: node.opacity ?? null,
    blendMode: node.blendMode ?? null,
    isVisible: node.visible ?? true,
    effects: toFigmaEffects(node.effects),
  };
}

export function toShapeSpec(node: FrameNode | RectNode, context: BuildContext): ShapeSpec {
  return {
    ...toLayerSpec(node),
    fills: toFigmaPaints(node.fills, node.id, context),
    stroke: toStrokeSpec(node.strokes, node.id, context),
    corners: toCornerSpec(node.radius),
    numberBindings: bindNumbers(node, context.variables),
  };
}

function toStrokeSpec(
  stroke: Stroke | undefined,
  nodeId: string,
  context: BuildContext,
): StrokeSpec | null {
  if (stroke === undefined) {
    return null;
  }
  const [top, right, bottom, left] = stroke.weights;

  return {
    paints: toFigmaPaints(stroke.paints, nodeId, context),
    top,
    right,
    bottom,
    left,
    align: stroke.align,
    dashPattern: stroke.dash ?? [],
  };
}

function toCornerSpec(radius: FrameNode["radius"]): CornerSpec | null {
  if (radius === undefined) {
    return null;
  }
  const [topLeft, topRight, bottomRight, bottomLeft] = radius;
  return { topLeft, topRight, bottomRight, bottomLeft };
}
