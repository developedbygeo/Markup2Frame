import type { UsedFamily } from "../types/index.ts";

const GENERIC_FAMILIES = new Set([
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "system-ui",
  "ui-serif",
  "ui-sans-serif",
  "ui-monospace",
  "ui-rounded",
  "emoji",
  "math",
  "fangsong",
  "-apple-system",
  "blinkmacsystemfont",
]);
const LAST_RESORT_FAMILY = "sans-serif";

export function isGenericFamily(family: string): boolean {
  return GENERIC_FAMILIES.has(family.toLowerCase());
}

export function pickUsedFamily(
  families: string[],
  isAvailable: (family: string) => boolean,
): UsedFamily {
  const usedIndex = families.findIndex((family) => isGenericFamily(family) || isAvailable(family));
  if (usedIndex === -1) {
    const [family = LAST_RESORT_FAMILY, ...fallbacks] = families;
    return { family, fallbacks };
  }

  const [family = LAST_RESORT_FAMILY, ...fallbacks] = families.slice(usedIndex);
  return { family, fallbacks };
}
