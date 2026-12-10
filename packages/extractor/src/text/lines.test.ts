import { describe, expect, it } from "vitest";
import type { PageBox } from "../types/index.ts";
import { countLines, measureTextBox } from "./lines.ts";

const CONTAINER_CONTENT_BOX = { x: 40, y: 40, width: 480, height: 96 };

function lineRect(x: number, y: number, width: number, height = 18): PageBox {
  return { x, y, width, height };
}

describe("countLines", () => {
  it("counts rects at different heights as separate lines", () => {
    expect(countLines([lineRect(40, 43, 400), lineRect(40, 67, 300)])).toBe(2);
  });

  it("counts several rects on the same line once", () => {
    const rects = [lineRect(40, 43, 100), lineRect(140, 43, 80), lineRect(40, 67, 300)];

    expect(countLines(rects)).toBe(2);
  });

  it("keeps a taller rect on the line it overlaps", () => {
    const rects = [lineRect(40, 43, 100, 18), lineRect(140, 39, 80, 26)];

    expect(countLines(rects)).toBe(1);
  });

  it("returns zero without rects", () => {
    expect(countLines([])).toBe(0);
  });
});

describe("measureTextBox", () => {
  it("returns null when nothing was rendered", () => {
    const textBox = measureTextBox({
      lineRects: [],
      lineHeightInPixels: 24,
      containerContentBox: CONTAINER_CONTENT_BOX,
    });

    expect(textBox).toBeNull();
  });

  it("hugs a single line horizontally and gives it the full line height", () => {
    const textBox = measureTextBox({
      lineRects: [lineRect(60, 43, 85)],
      lineHeightInPixels: 24,
      containerContentBox: CONTAINER_CONTENT_BOX,
    });

    expect(textBox).toEqual({ box: { x: 60, y: 40, width: 85, height: 24 }, lineCount: 1 });
  });

  it("gives wrapping text the width of its container", () => {
    const textBox = measureTextBox({
      lineRects: [lineRect(40, 43, 470), lineRect(40, 67, 200)],
      lineHeightInPixels: 24,
      containerContentBox: CONTAINER_CONTENT_BOX,
    });

    expect(textBox).toEqual({ box: { x: 40, y: 40, width: 480, height: 48 }, lineCount: 2 });
  });

  it("uses the rendered rects when the line height is automatic", () => {
    const textBox = measureTextBox({
      lineRects: [lineRect(60, 43, 85)],
      lineHeightInPixels: null,
      containerContentBox: CONTAINER_CONTENT_BOX,
    });

    expect(textBox?.box).toEqual({ x: 60, y: 43, width: 85, height: 18 });
  });
});
