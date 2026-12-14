import type { FontResolution, RequestedFont } from "../types/index.ts";
import { isGenericFamily } from "./generic-family.ts";
import { traitsOfStyle } from "./style-traits.ts";

export const LAST_RESORT_FAMILY = "Inter";
const LAST_RESORT_FONT: FontName = { family: LAST_RESORT_FAMILY, style: "Regular" };
const ITALIC_MISMATCH_PENALTY = 1000;

export function resolveFont(
  requested: RequestedFont,
  availableFonts: readonly FontName[],
): FontResolution {
  const exactMatch = availableFonts.find(
    (font) => isSameFamily(font.family, requested.family) && font.style === requested.style,
  );
  if (exactMatch !== undefined) {
    return { font: exactMatch, isSubstitute: false };
  }

  const familiesToTry = [requested.family, ...requested.fallbacks, LAST_RESORT_FAMILY];
  const namesNoParticularFont = isGenericFamily(requested.family);
  const wantsItalic = traitsOfStyle(requested.style).isItalic;

  for (const [index, family] of familiesToTry.entries()) {
    const closest = closestStyle(family, requested.weight, wantsItalic, availableFonts);
    if (closest !== null) {
      const isRequestedFamily = index === 0;
      const hasRequestedLook = isRequestedFamily && looksTheSame(closest, requested);
      return { font: closest, isSubstitute: !hasRequestedLook && !namesNoParticularFont };
    }
  }
  return { font: LAST_RESORT_FONT, isSubstitute: true };
}

export function fontKey(font: Pick<FontName, "family" | "style">): string {
  return `${font.family}\n${font.style}`;
}

function closestStyle(
  family: string,
  weight: number,
  wantsItalic: boolean,
  availableFonts: readonly FontName[],
): FontName | null {
  let closest: FontName | null = null;
  let smallestDistance = Number.POSITIVE_INFINITY;

  for (const font of availableFonts) {
    if (!isSameFamily(font.family, family)) {
      continue;
    }
    const traits = traitsOfStyle(font.style);
    const italicPenalty = traits.isItalic === wantsItalic ? 0 : ITALIC_MISMATCH_PENALTY;
    const distance = Math.abs(traits.weight - weight) + italicPenalty;
    if (distance < smallestDistance) {
      closest = font;
      smallestDistance = distance;
    }
  }
  return closest;
}

function looksTheSame(font: FontName, requested: RequestedFont): boolean {
  const traits = traitsOfStyle(font.style);
  const requestedTraits = traitsOfStyle(requested.style);
  return traits.weight === requested.weight && traits.isItalic === requestedTraits.isItalic;
}

function isSameFamily(first: string, second: string): boolean {
  return first.toLowerCase() === second.toLowerCase();
}
