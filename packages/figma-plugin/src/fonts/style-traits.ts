import type { StyleTraits } from "../types/index.ts";

const REGULAR_WEIGHT = 400;

const WEIGHT_KEYWORDS: [keyword: string, weight: number][] = [
  ["hairline", 100],
  ["thin", 100],
  ["extralight", 200],
  ["ultralight", 200],
  ["semibold", 600],
  ["demibold", 600],
  ["extrabold", 800],
  ["ultrabold", 800],
  ["light", 300],
  ["medium", 500],
  ["bold", 700],
  ["black", 900],
  ["heavy", 900],
];

export function traitsOfStyle(styleName: string): StyleTraits {
  const normalized = styleName.toLowerCase().replace(/[\s_-]/g, "");
  const keyword = WEIGHT_KEYWORDS.find(([candidate]) => normalized.includes(candidate));

  return {
    weight: keyword?.[1] ?? REGULAR_WEIGHT,
    isItalic: normalized.includes("italic") || normalized.includes("oblique"),
  };
}
