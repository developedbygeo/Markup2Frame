import type { FrameNode } from "@markup2frame/schema/types";
import { mapBackground } from "../styles/background.ts";
import { mapBlendMode } from "../styles/blend-mode.ts";
import { mapBorder } from "../styles/border.ts";
import { mapOpacity } from "../styles/opacity.ts";
import { mapRadius } from "../styles/radius.ts";
import { mapShadows } from "../styles/shadows.ts";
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
  if (style.transform !== "none") {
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

    visuals.fills = background.value;
    visuals.strokes = border.value;
    visuals.effects = effectsOrUndefined(shadows.value);
    unsupported.push(...background.unsupported, ...border.unsupported, ...shadows.unsupported);
  }

  context.warnUnsupported(nodeId, unsupported);
  return visuals;
}

function effectsOrUndefined(effects: NonNullable<FrameNode["effects"]>): FrameNode["effects"] {
  return effects.length === 0 ? undefined : effects;
}
