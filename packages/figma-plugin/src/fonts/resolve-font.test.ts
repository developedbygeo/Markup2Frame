import { describe, expect, it } from "vitest";
import { INTER_FONTS } from "../testing/fake-figma.ts";
import { font } from "../testing/tree-builders.ts";
import { fontKey, resolveFont } from "./resolve-font.ts";

const ARIAL_FONTS: FontName[] = [
  { family: "Arial", style: "Regular" },
  { family: "Arial", style: "Bold" },
  { family: "Arial", style: "Italic" },
];
const AVAILABLE = [...INTER_FONTS, ...ARIAL_FONTS];

describe("resolveFont", () => {
  it("uses the requested font when Figma has it", () => {
    const requested = font({ family: "Arial", style: "Bold", weight: 700 });

    expect(resolveFont(requested, AVAILABLE)).toEqual({
      font: { family: "Arial", style: "Bold" },
      isSubstitute: false,
    });
  });

  it("matches the family regardless of letter case", () => {
    const requested = font({ family: "arial", style: "Regular" });

    expect(resolveFont(requested, AVAILABLE).font).toEqual({ family: "Arial", style: "Regular" });
  });

  it("finds the style Figma names differently for the same weight", () => {
    const requested = font({ style: "SemiBold", weight: 600 });

    expect(resolveFont(requested, AVAILABLE)).toEqual({
      font: { family: "Inter", style: "Semi Bold" },
      isSubstitute: false,
    });
  });

  it("falls back to the nearest weight of the same family and says so", () => {
    const requested = font({ family: "Arial", style: "Semi Bold", weight: 600 });

    expect(resolveFont(requested, AVAILABLE)).toEqual({
      font: { family: "Arial", style: "Bold" },
      isSubstitute: true,
    });
  });

  it("keeps italic text italic when choosing the nearest style", () => {
    const requested = font({ style: "Semi Bold Italic", weight: 600 });

    expect(resolveFont(requested, AVAILABLE).font).toEqual({
      family: "Inter",
      style: "Bold Italic",
    });
  });

  it("tries the fallback families in order when the family is missing", () => {
    const requested = font({
      family: "Helvetica Neue",
      style: "Bold",
      weight: 700,
      fallbacks: ["Missing Sans", "Arial", "sans-serif"],
    });

    expect(resolveFont(requested, AVAILABLE)).toEqual({
      font: { family: "Arial", style: "Bold" },
      isSubstitute: true,
    });
  });

  it("does not call it a substitute when the page only asked for a kind of font", () => {
    const requested = font({
      family: "ui-sans-serif",
      style: "Bold",
      weight: 700,
      fallbacks: ["system-ui", "Arial", "sans-serif"],
    });

    expect(resolveFont(requested, AVAILABLE)).toEqual({
      font: { family: "Arial", style: "Bold" },
      isSubstitute: false,
    });
  });

  it("uses Inter at the matching weight as the last resort", () => {
    const requested = font({ family: "Missing Sans", style: "Medium", weight: 500 });

    expect(resolveFont(requested, AVAILABLE)).toEqual({
      font: { family: "Inter", style: "Medium" },
      isSubstitute: true,
    });
  });

  it("still names a font when Figma lists none", () => {
    expect(resolveFont(font({ family: "Missing Sans" }), [])).toEqual({
      font: { family: "Inter", style: "Regular" },
      isSubstitute: true,
    });
  });
});

describe("fontKey", () => {
  it("tells apart fonts that share a family or a style", () => {
    const keys = new Set([
      fontKey({ family: "Inter", style: "Bold" }),
      fontKey({ family: "Inter", style: "Regular" }),
      fontKey({ family: "Arial", style: "Bold" }),
    ]);

    expect(keys.size).toBe(3);
  });
});
