import type { FrameNode } from "@markup2frame/schema/types";
import { mapBackground } from "../styles/background.ts";
import { mapBlendMode } from "../styles/blend-mode.ts";
import { mapBorder } from "../styles/border.ts";
import { mapBackdropFilter, mapFilter } from "../styles/filter.ts";
import { mapOpacity } from "../styles/opacity.ts";
import { mapRadius } from "../styles/radius.ts";
import { mapShadows } from "../styles/shadows.ts";
import { classifyTransform } from "../styles/transform.ts";
import type { BoxVisuals, ExtractionContext, PageBox } from "../types/index.ts";
import { isPainted, readBackgroundStyle, readBorderSides, readCornerRadii } from "./read-styles.ts";

export function readBoxVisuals(
  style: CSSStyleDeclaration,
  box: PageBox,
  nodeId: string,
  context: ExtractionContext,
): BoxVisuals {
  const blendMode = mapBlendMode(style.mixBlendMode);
  const unsupported = [...blendMode.unsupported];
  if (classifyTransform(style.transform).kind === "OTHER") {
    unsupported.push("transform");
  }

  const visuals: BoxVisuals = {
    fills: [],
    radius: mapRadius(readCornerRadii(style), box),
    opacity: mapOpacity(style.opacity),
    blendMode: blendMode.value,
  };

  if (isPainted(style)) {
    const background = mapBackground(readBackgroundStyle(style), box, context.registerImage);
    const border = mapBorder(readBorderSides(style));
    const shadows = mapShadows(style.boxShadow);
    const layerBlur = mapFilter(style.filter);
    const backgroundBlur = mapBackdropFilter(readBackdropFilter(style));

    visuals.fills = background.value;
    visuals.strokes = border.value;
    visuals.effects = effectsOrUndefined([
      ...shadows.value,
      ...layerBlur.value,
      ...backgroundBlur.value,
    ]);
    unsupported.push(
      ...background.unsupported,
      ...border.unsupported,
      ...shadows.unsupported,
      ...layerBlur.unsupported,
      ...backgroundBlur.unsupported,
    );
  }

  context.warnUnsupported(nodeId, unsupported);
  return visuals;
}

function readBackdropFilter(style: CSSStyleDeclaration): string {
  return style.backdropFilter || style.getPropertyValue("-webkit-backdrop-filter");
}

function effectsOrUndefined(effects: NonNullable<FrameNode["effects"]>): FrameNode["effects"] {
  return effects.length === 0 ? undefined : effects;
}
