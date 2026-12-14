import type { TextRun } from "@markup2frame/schema/types";
import type { FontAvailabilityCheck } from "../types/index.ts";
import { pickUsedFamily } from "./used-family.ts";

const WEIGHT_NAMES: Partial<Record<number, string>> = {
  100: "Thin",
  200: "Extra Light",
  300: "Light",
  400: "Regular",
  500: "Medium",
  600: "Semi Bold",
  700: "Bold",
  800: "Extra Bold",
  900: "Black",
};
const REGULAR_WEIGHT = 400;
const LIGHTEST_WEIGHT = 100;
const HEAVIEST_WEIGHT = 900;
const WEIGHT_STEP = 100;

export function parseFontFamilies(cssFontFamily: string): string[] {
  return cssFontFamily
    .split(",")
    .map((family) => family.trim().replace(/^(["'])(.*)\1$/, "$2"))
    .filter((family) => family !== "");
}

export function fontStyleName(weight: number, isItalic: boolean): string {
  const nearestNamedWeight = Math.round(weight / WEIGHT_STEP) * WEIGHT_STEP;
  const namedWeight = Math.min(HEAVIEST_WEIGHT, Math.max(LIGHTEST_WEIGHT, nearestNamedWeight));
  const weightName = WEIGHT_NAMES[namedWeight] ?? "Regular";

  if (!isItalic) {
    return weightName;
  }
  return namedWeight === REGULAR_WEIGHT ? "Italic" : `${weightName} Italic`;
}

export function toFont(
  cssFontFamily: string,
  cssFontWeight: string,
  cssFontStyle: string,
  isAvailable: FontAvailabilityCheck,
): TextRun["font"] {
  const { family, fallbacks } = pickUsedFamily(parseFontFamilies(cssFontFamily), isAvailable);
  const parsedWeight = Number(cssFontWeight);
  const weight = Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : REGULAR_WEIGHT;
  const isItalic = cssFontStyle.startsWith("italic") || cssFontStyle.startsWith("oblique");

  return { family, style: fontStyleName(weight, isItalic), weight, fallbacks };
}
