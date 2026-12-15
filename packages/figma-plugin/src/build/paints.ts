import type {
  Effect as TreeEffect,
  Paint as TreePaint,
  RGBA as TreeColor,
} from "@markup2frame/schema/types";
import type { BuildContext } from "../types/index.ts";

const MISSING_IMAGE_GRAY = 0.85;

export function toFigmaPaints(
  paints: readonly TreePaint[],
  nodeId: string,
  context: BuildContext,
): Paint[] {
  return paints.map((paint) => toFigmaPaint(paint, nodeId, context));
}

export function toFigmaEffects(effects: readonly TreeEffect[] | undefined): Effect[] {
  return (effects ?? []).map(toFigmaEffect);
}

function toFigmaEffect(effect: TreeEffect): Effect {
  if ("radius" in effect) {
    return { type: effect.type, blurType: "NORMAL", radius: effect.radius, visible: true };
  }
  return {
    type: effect.type,
    color: effect.color,
    offset: { x: effect.x, y: effect.y },
    radius: effect.blur,
    spread: effect.spread,
    visible: true,
    blendMode: "NORMAL",
  };
}

function toFigmaPaint(paint: TreePaint, nodeId: string, context: BuildContext): Paint {
  switch (paint.type) {
    case "SOLID":
      return solidPaint(paint.color, context.variables.colorVariableId(paint.color));
    case "GRADIENT_LINEAR":
    case "GRADIENT_RADIAL":
    case "GRADIENT_ANGULAR":
      return {
        type: paint.type,
        gradientTransform: paint.transform,
        gradientStops: paint.stops.map((stop) => ({ position: stop.pos, color: stop.color })),
      };
    case "IMAGE":
      return imagePaint(paint, nodeId, context);
  }
}

function solidPaint(color: TreeColor, variableId: string | null = null): SolidPaint {
  const paint: SolidPaint = {
    type: "SOLID",
    color: { r: color.r, g: color.g, b: color.b },
    opacity: color.a,
  };
  if (variableId === null) {
    return paint;
  }
  return { ...paint, boundVariables: { color: { type: "VARIABLE_ALIAS", id: variableId } } };
}

function imagePaint(
  paint: Extract<TreePaint, { type: "IMAGE" }>,
  nodeId: string,
  context: BuildContext,
): Paint {
  const imageHash = context.imageHashByAssetId.get(paint.assetId);
  if (imageHash === undefined) {
    context.warn({
      code: "ASSET_SKIPPED",
      message: "An image could not be loaded from the app, so a gray fill was used.",
      nodeId,
    });
    return solidPaint({
      r: MISSING_IMAGE_GRAY,
      g: MISSING_IMAGE_GRAY,
      b: MISSING_IMAGE_GRAY,
      a: 1,
    });
  }
  return { type: "IMAGE", imageHash, scaleMode: paint.scaleMode, opacity: paint.opacity ?? 1 };
}
