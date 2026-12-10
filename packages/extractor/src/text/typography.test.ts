import { describe, expect, it } from "vitest";
import {
  mapDecoration,
  mapTextAlign,
  mapTextCase,
  parseLetterSpacing,
  parseLineHeight,
} from "./typography.ts";

describe("parseLineHeight", () => {
  it("reads a pixel line height", () => {
    expect(parseLineHeight("24px")).toEqual({ unit: "PIXELS", value: 24 });
  });

  it("maps normal to automatic", () => {
    expect(parseLineHeight("normal")).toEqual({ unit: "AUTO" });
  });
});

describe("parseLetterSpacing", () => {
  it("maps normal to zero", () => {
    expect(parseLetterSpacing("normal")).toEqual({ unit: "PIXELS", value: 0 });
  });

  it("reads a pixel value", () => {
    expect(parseLetterSpacing("-0.5px")).toEqual({ unit: "PIXELS", value: -0.5 });
  });
});

describe("mapTextAlign", () => {
  it.each([
    ["start", "LEFT"],
    ["left", "LEFT"],
    ["center", "CENTER"],
    ["end", "RIGHT"],
    ["justify", "JUSTIFIED"],
  ])("maps %s to %s", (cssTextAlign, expected) => {
    expect(mapTextAlign(cssTextAlign)).toBe(expected);
  });
});

describe("mapTextCase", () => {
  it("maps uppercase", () => {
    expect(mapTextCase("uppercase")).toBe("UPPER");
  });

  it("omits the default", () => {
    expect(mapTextCase("none")).toBeUndefined();
  });
});

describe("mapDecoration", () => {
  it("prefers underline when both are set", () => {
    expect(mapDecoration(true, true)).toBe("UNDERLINE");
  });

  it("maps line-through", () => {
    expect(mapDecoration(false, true)).toBe("STRIKETHROUGH");
  });

  it("omits decoration when there is none", () => {
    expect(mapDecoration(false, false)).toBeUndefined();
  });
});
