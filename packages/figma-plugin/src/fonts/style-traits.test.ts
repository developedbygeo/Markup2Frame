import { describe, expect, it } from "vitest";
import { traitsOfStyle } from "./style-traits.ts";

describe("traitsOfStyle", () => {
  it.each([
    ["Thin", 100],
    ["Extra Light", 200],
    ["ExtraLight", 200],
    ["Light", 300],
    ["Regular", 400],
    ["Book", 400],
    ["Medium", 500],
    ["Semi Bold", 600],
    ["SemiBold", 600],
    ["Demi-Bold", 600],
    ["Bold", 700],
    ["Extra Bold", 800],
    ["Ultra_Bold", 800],
    ["Black", 900],
    ["Heavy", 900],
  ])("reads %s as weight %d", (styleName, weight) => {
    expect(traitsOfStyle(styleName).weight).toBe(weight);
  });

  it("treats a plain Italic as regular weight", () => {
    expect(traitsOfStyle("Italic")).toEqual({ weight: 400, isItalic: true });
  });

  it("reads weight and slant from a combined name", () => {
    expect(traitsOfStyle("Semi Bold Italic")).toEqual({ weight: 600, isItalic: true });
  });

  it("treats oblique as italic", () => {
    expect(traitsOfStyle("Bold Oblique").isItalic).toBe(true);
  });

  it("is upright unless the name says otherwise", () => {
    expect(traitsOfStyle("Medium").isItalic).toBe(false);
  });
});
