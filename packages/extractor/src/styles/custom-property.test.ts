import { describe, expect, it } from "vitest";
import { declaresOnRoot, parseTokenNumber, toVariable } from "./custom-property.ts";

const BLUE = { r: 0, g: 0, b: 1, a: 1 };
const onlyBlue = (cssValue: string) => (cssValue === "#0000ff" ? BLUE : null);

describe("parseTokenNumber", () => {
  it.each([
    ["16px", 16],
    ["1.5", 1.5],
    ["0.5rem", 8],
  ])("reads %s as a number of pixels", (cssValue, pixels) => {
    expect(parseTokenNumber(cssValue, 16)).toBe(pixels);
  });

  it.each(["50%", "1em", "calc(4px * 2)", "#fff"])("reads no number from %s", (cssValue) => {
    expect(parseTokenNumber(cssValue, 16)).toBeNull();
  });
});

describe("toVariable", () => {
  it("makes a number variable from a length", () => {
    expect(toVariable("--gap", " 24px", 16, onlyBlue)).toEqual({
      name: "--gap",
      type: "NUMBER",
      value: 24,
    });
  });

  it("makes a colour variable from a colour", () => {
    expect(toVariable("--brand", "#0000ff", 16, onlyBlue)).toEqual({
      name: "--brand",
      type: "COLOR",
      value: BLUE,
    });
  });

  it("makes nothing from a value that is neither", () => {
    expect(toVariable("--font", "Inter, sans-serif", 16, onlyBlue)).toBeNull();
    expect(toVariable("--empty", "  ", 16, onlyBlue)).toBeNull();
  });
});

describe("declaresOnRoot", () => {
  it.each([":root", "html", "body, :root", "HTML"])("accepts the selector %s", (selector) => {
    expect(declaresOnRoot(selector)).toBe(true);
  });

  it.each([".theme", ":root .card", "html.dark"])("skips the selector %s", (selector) => {
    expect(declaresOnRoot(selector)).toBe(false);
  });
});
