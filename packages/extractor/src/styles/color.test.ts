import { describe, expect, it } from "vitest";
import { isVisibleColor, parseColor } from "./color.ts";

describe("parseColor", () => {
  it("reads rgb()", () => {
    expect(parseColor("rgb(255, 0, 51)")).toEqual({ r: 1, g: 0, b: 0.2, a: 1 });
  });

  it("reads rgba() with alpha", () => {
    expect(parseColor("rgba(0, 0, 0, 0.25)")).toEqual({ r: 0, g: 0, b: 0, a: 0.25 });
  });

  it("reads the space separated syntax with a percentage alpha", () => {
    expect(parseColor("rgb(255 255 255 / 50%)")).toEqual({ r: 1, g: 1, b: 1, a: 0.5 });
  });

  it("reads color(srgb …)", () => {
    expect(parseColor("color(srgb 1 0.5 0 / 0.8)")).toEqual({ r: 1, g: 0.5, b: 0, a: 0.8 });
  });

  it("reads transparent", () => {
    expect(parseColor("transparent")).toEqual({ r: 0, g: 0, b: 0, a: 0 });
  });

  it("clamps channels that are out of range", () => {
    expect(parseColor("rgb(300, -20, 0)")).toEqual({ r: 1, g: 0, b: 0, a: 1 });
  });

  it.each(["color(display-p3 1 0 0)", "oklch(0.7 0.1 200)", "red", "rgb(1, 2)", ""])(
    "returns null for %j",
    (cssColor) => {
      expect(parseColor(cssColor)).toBeNull();
    },
  );
});

describe("isVisibleColor", () => {
  it("treats a fully transparent color as invisible", () => {
    expect(isVisibleColor(parseColor("rgba(0, 0, 0, 0)"))).toBe(false);
  });

  it("treats a translucent color as visible", () => {
    expect(isVisibleColor(parseColor("rgba(0, 0, 0, 0.1)"))).toBe(true);
  });
});
