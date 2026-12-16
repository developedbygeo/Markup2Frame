import type { ImageComparison, RgbaImage } from "./types/index.ts";

interface ComparedImages {
  page: RgbaImage;
  figma: RgbaImage;
  comparison: ImageComparison;
}

export function fidelityReport(
  name: string,
  viewportWidth: number,
  images: ComparedImages,
): string {
  const { page, figma, comparison } = images;
  const lines = [
    `${name} at ${viewportWidth} px`,
    `  page   ${sizeOf(page)}`,
    `  figma  ${sizeOf(figma)}`,
    `  different pixels: ${comparison.differentPixels} of ${comparison.width * comparison.height} (${comparison.differentPercent.toFixed(2)}%)`,
  ];
  if (!comparison.sizesMatch) {
    lines.push("  The sizes differ; the area only one image has counts as different.");
  }
  return lines.join("\n");
}

function sizeOf(image: RgbaImage): string {
  return `${image.width} × ${image.height}`;
}
