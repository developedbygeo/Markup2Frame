import { describe, expect, it } from "vitest";
import { fontStyleName, parseFontFamilies, toFont } from "./font.ts";

describe("parseFontFamilies", () => {
  it("strips quotes and keeps the order", () => {
    expect(parseFontFamilies(`"Helvetica Neue", 'Inter', Arial, sans-serif`)).toEqual([
      "Helvetica Neue",
      "Inter",
      "Arial",
      "sans-serif",
    ]);
  });
});

describe("fontStyleName", () => {
  it.each([
    [400, false, "Regular"],
    [400, true, "Italic"],
    [600, false, "Semi Bold"],
    [700, true, "Bold Italic"],
    [450, false, "Medium"],
    [1000, false, "Black"],
    [1, false, "Thin"],
  ])("names weight %d (italic: %s) %s", (weight, isItalic, expected) => {
    expect(fontStyleName(weight, isItalic)).toBe(expected);
  });
});

const everyFontIsInstalled = (): boolean => true;

describe("toFont", () => {
  it("uses the first family and keeps the rest as fallbacks", () => {
    expect(toFont("Arial, sans-serif", "700", "normal", everyFontIsInstalled)).toEqual({
      family: "Arial",
      style: "Bold",
      weight: 700,
      fallbacks: ["sans-serif"],
    });
  });

  it("names the family the browser used, skipping ones that are not installed", () => {
    const onlyGeorgiaIsInstalled = (family: string): boolean => family === "Georgia";

    const font = toFont(
      '"Iowan Old Style", Georgia, serif',
      "400",
      "normal",
      onlyGeorgiaIsInstalled,
    );

    expect(font).toMatchObject({ family: "Georgia", fallbacks: ["serif"] });
  });

  it("treats oblique as italic", () => {
    expect(toFont("Arial", "400", "oblique 10deg", everyFontIsInstalled).style).toBe("Italic");
  });

  it("falls back to regular weight when the weight is not a number", () => {
    expect(toFont("Arial", "bold", "normal", everyFontIsInstalled).weight).toBe(400);
  });
});
