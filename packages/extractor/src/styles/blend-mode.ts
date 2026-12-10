import type { BlendMode } from "@markup2frame/schema/types";
import type { StyleMapping } from "../types/index.ts";

const BLEND_MODE_BY_CSS_KEYWORD: Partial<Record<string, BlendMode>> = {
  multiply: "MULTIPLY",
  screen: "SCREEN",
  overlay: "OVERLAY",
  darken: "DARKEN",
  lighten: "LIGHTEN",
  "color-dodge": "COLOR_DODGE",
  "color-burn": "COLOR_BURN",
  "hard-light": "HARD_LIGHT",
  "soft-light": "SOFT_LIGHT",
  difference: "DIFFERENCE",
  exclusion: "EXCLUSION",
  hue: "HUE",
  saturation: "SATURATION",
  color: "COLOR",
  luminosity: "LUMINOSITY",
};

export function mapBlendMode(cssMixBlendMode: string): StyleMapping<BlendMode | undefined> {
  const keyword = cssMixBlendMode.trim().toLowerCase();
  if (keyword === "normal" || keyword === "") {
    return { value: undefined, unsupported: [] };
  }

  const blendMode = BLEND_MODE_BY_CSS_KEYWORD[keyword];
  if (blendMode === undefined) {
    return { value: undefined, unsupported: [`mix-blend-mode: ${keyword}`] };
  }
  return { value: blendMode, unsupported: [] };
}
