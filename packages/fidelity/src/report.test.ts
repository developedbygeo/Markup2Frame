import { describe, expect, it } from "vitest";
import { compareImages } from "./compare-images.ts";
import { fidelityReport } from "./report.ts";
import type { RgbaImage } from "./types/index.ts";

function white(width: number, height: number): RgbaImage {
  return { width, height, data: new Uint8Array(width * height * 4).fill(255) };
}

describe("fidelityReport", () => {
  it("prints the sizes and the share of different pixels", () => {
    const page = white(10, 10);
    const figma = white(10, 10);

    const report = fidelityReport("card", 1440, {
      page,
      figma,
      comparison: compareImages(page, figma),
    });

    expect(report).toBe(
      [
        "card at 1440 px",
        "  page   10 × 10",
        "  figma  10 × 10",
        "  different pixels: 0 of 100 (0.00%)",
      ].join("\n"),
    );
  });

  it("says when the sizes differ", () => {
    const page = white(10, 10);
    const figma = white(10, 9);

    const report = fidelityReport("card", 390, {
      page,
      figma,
      comparison: compareImages(page, figma),
    });

    expect(report).toContain("different pixels: 10 of 100 (10.00%)");
    expect(report).toContain("The sizes differ");
  });
});
