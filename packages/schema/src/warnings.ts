import type { WarningCode } from "./types/warnings.ts";

export const WARNINGS = {
  FONT_FALLBACK:
    "A font was not available in Figma, so a substitute was used. Text may wrap differently.",
  ASSET_SKIPPED: "An image could not be loaded and was replaced by a placeholder.",
  TIMEOUT_PARTIAL: "The page did not finish loading in time. Some fonts or images may be missing.",
  GRID_FALLBACK_ABSOLUTE:
    "A CSS grid could not be turned into a Figma grid, so its children keep fixed positions.",
  UNSUPPORTED_CSS: "A CSS feature has no Figma equivalent and was left out or approximated.",
} as const;

export function isWarningCode(code: string): code is WarningCode {
  return Object.hasOwn(WARNINGS, code);
}
