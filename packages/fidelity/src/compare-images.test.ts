import { describe, expect, it } from "vitest";
import { compareImages } from "./compare-images.ts";
import type { RgbaImage } from "./types/index.ts";

type Colour = [number, number, number, number];

const WHITE: Colour = [255, 255, 255, 255];
const BLACK: Colour = [0, 0, 0, 255];
const RED: Colour = [255, 0, 0, 255];

function image(
  width: number,
  height: number,
  colourAt: (x: number, y: number) => Colour,
): RgbaImage {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      data.set(colourAt(x, y), (y * width + x) * 4);
    }
  }
  return { width, height, data };
}

function plain(width: number, height: number, colour: Colour): RgbaImage {
  return image(width, height, () => colour);
}

function pixelOf(picture: RgbaImage, x: number, y: number): number[] {
  const start = (y * picture.width + x) * 4;
  return [...picture.data.subarray(start, start + 4)];
}

describe("compareImages", () => {
  it("finds no difference between two equal images", () => {
    const comparison = compareImages(plain(10, 10, WHITE), plain(10, 10, WHITE));

    expect(comparison.differentPixels).toBe(0);
    expect(comparison.differentPercent).toBe(0);
    expect(comparison.sizesMatch).toBe(true);
  });

  it("counts the pixels whose colour differs", () => {
    const page = plain(10, 10, WHITE);
    const figma = image(10, 10, (x, y) => (x >= 5 && y < 4 ? BLACK : WHITE));

    const comparison = compareImages(page, figma);

    expect(comparison.differentPixels).toBe(20);
    expect(comparison.differentPercent).toBe(20);
  });

  it("tolerates a colour that is almost the same", () => {
    const comparison = compareImages(plain(4, 4, WHITE), plain(4, 4, [253, 254, 255, 255]));

    expect(comparison.differentPixels).toBe(0);
  });

  it("counts the area only one image has as different", () => {
    const comparison = compareImages(plain(10, 10, WHITE), plain(10, 8, WHITE));

    expect(comparison).toMatchObject({
      width: 10,
      height: 10,
      differentPixels: 20,
      differentPercent: 20,
      sizesMatch: false,
    });
  });

  it("handles one image being wider and the other taller", () => {
    const comparison = compareImages(plain(6, 10, WHITE), plain(10, 5, WHITE));

    expect(comparison.width).toBe(10);
    expect(comparison.height).toBe(10);
    expect(comparison.differentPixels).toBe(100 - 6 * 5);
  });

  it("paints the area only one image has red in the difference image", () => {
    const { difference } = compareImages(plain(4, 4, WHITE), plain(4, 2, WHITE));

    expect(difference.width).toBe(4);
    expect(difference.height).toBe(4);
    expect(pixelOf(difference, 0, 3)).toEqual(RED);
    expect(pixelOf(difference, 0, 0)).not.toEqual(RED);
  });
});
