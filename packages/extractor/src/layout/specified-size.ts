import type { SpecifiedSize } from "../types/index.ts";

const CONTENT_SIZED_KEYWORDS = new Set(["auto", "fit-content", "max-content", "min-content"]);

export function classifySpecifiedSize(cssSize: string | null): SpecifiedSize {
  if (cssSize === null) {
    return "UNKNOWN";
  }
  const size = cssSize.trim();
  if (CONTENT_SIZED_KEYWORDS.has(size) || size.startsWith("fit-content(")) {
    return "AUTO";
  }
  return size === "100%" ? "FULL" : "OTHER";
}

export function isLeftToLayout(specifiedSize: SpecifiedSize): boolean {
  return specifiedSize === "AUTO" || specifiedSize === "UNKNOWN";
}
