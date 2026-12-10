import { clampToRatio } from "./css-values.ts";

export function mapOpacity(cssOpacity: string): number | undefined {
  const opacity = Number(cssOpacity);
  if (cssOpacity.trim() === "" || Number.isNaN(opacity) || opacity >= 1) {
    return undefined;
  }
  return clampToRatio(opacity);
}
