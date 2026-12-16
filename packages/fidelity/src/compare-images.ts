import pixelmatch from "pixelmatch";
import type { ImageComparison, RgbaImage } from "./types/index.ts";

const BYTES_PER_PIXEL = 4;
const COLOUR_TOLERANCE = 0.1;
const MISSING_AREA_COLOUR = [255, 0, 0, 255];

export function compareImages(page: RgbaImage, figma: RgbaImage): ImageComparison {
  const sharedWidth = Math.min(page.width, figma.width);
  const sharedHeight = Math.min(page.height, figma.height);
  const width = Math.max(page.width, figma.width);
  const height = Math.max(page.height, figma.height);

  const sharedDifference = new Uint8Array(sharedWidth * sharedHeight * BYTES_PER_PIXEL);
  const differentInSharedArea = pixelmatch(
    cropped(page, sharedWidth, sharedHeight),
    cropped(figma, sharedWidth, sharedHeight),
    sharedDifference,
    sharedWidth,
    sharedHeight,
    { threshold: COLOUR_TOLERANCE },
  );
  const pixelsOnlyOneImageHas = width * height - sharedWidth * sharedHeight;
  const differentPixels = differentInSharedArea + pixelsOnlyOneImageHas;

  return {
    width,
    height,
    differentPixels,
    differentPercent: (differentPixels / (width * height)) * 100,
    sizesMatch: pixelsOnlyOneImageHas === 0,
    difference: onMissingAreaBackground(
      { width: sharedWidth, height: sharedHeight, data: sharedDifference },
      width,
      height,
    ),
  };
}

function cropped(image: RgbaImage, width: number, height: number): Uint8Array {
  if (image.width === width && image.height === height) {
    return image.data;
  }
  const data = new Uint8Array(width * height * BYTES_PER_PIXEL);
  copyRows(image, data, width, height);
  return data;
}

function onMissingAreaBackground(image: RgbaImage, width: number, height: number): RgbaImage {
  const data = new Uint8Array(width * height * BYTES_PER_PIXEL);
  for (let offset = 0; offset < data.length; offset += BYTES_PER_PIXEL) {
    data.set(MISSING_AREA_COLOUR, offset);
  }
  copyRows(image, data, width, image.height);
  return { width, height, data };
}

function copyRows(source: RgbaImage, target: Uint8Array, targetWidth: number, rows: number): void {
  const bytesPerCopiedRow = Math.min(source.width, targetWidth) * BYTES_PER_PIXEL;
  for (let row = 0; row < rows; row += 1) {
    const sourceStart = row * source.width * BYTES_PER_PIXEL;
    target.set(
      source.data.subarray(sourceStart, sourceStart + bytesPerCopiedRow),
      row * targetWidth * BYTES_PER_PIXEL,
    );
  }
}
