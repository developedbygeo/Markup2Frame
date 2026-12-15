import { describe, expect, it } from "vitest";
import {
  parseAngle,
  parseLengthPercentage,
  parsePercentage,
  parsePixels,
  splitOutsideParentheses,
} from "./css-values.ts";

describe("parsePixels", () => {
  it.each([
    ["12px", 12],
    ["0.5px", 0.5],
    ["-4px", -4],
    ["0", 0],
  ])("reads %s as %d", (cssLength, expected) => {
    expect(parsePixels(cssLength)).toBe(expected);
  });

  it.each(["50%", "auto", "1em", ""])("rejects %j", (cssLength) => {
    expect(parsePixels(cssLength)).toBeNull();
  });
});

describe("parsePercentage", () => {
  it("reads a percentage as a ratio", () => {
    expect(parsePercentage("25%")).toBe(0.25);
  });

  it("rejects a length", () => {
    expect(parsePercentage("25px")).toBeNull();
  });
});

describe("splitOutsideParentheses", () => {
  it("keeps commas inside functions together", () => {
    const parts = splitOutsideParentheses("rgb(0, 0, 0) 0px 1px, rgba(1, 2, 3, 0.5) 2px 2px", ",");

    expect(parts).toEqual(["rgb(0, 0, 0) 0px 1px", "rgba(1, 2, 3, 0.5) 2px 2px"]);
  });

  it("splits on spaces and drops empty parts", () => {
    expect(splitOutsideParentheses("rgb(0, 0, 0)  4px   inset", " ")).toEqual([
      "rgb(0, 0, 0)",
      "4px",
      "inset",
    ]);
  });
});

describe("parseAngle", () => {
  it.each([
    ["45deg", 45],
    ["0.25turn", 90],
    ["200grad", 180],
    ["-90deg", -90],
  ])("reads %s as degrees", (cssAngle, degrees) => {
    expect(parseAngle(cssAngle)).toBeCloseTo(degrees);
  });

  it("reads nothing from a value that is not an angle", () => {
    expect(parseAngle("50%")).toBeNull();
  });
});

describe("parseLengthPercentage", () => {
  it.each([
    ["30px", 30],
    ["25%", 50],
    ["calc(100% - 10px)", 190],
    ["calc(50% + 4px)", 104],
  ])("resolves %s against the full length", (cssLength, pixels) => {
    expect(parseLengthPercentage(cssLength, 200)).toBe(pixels);
  });

  it("reads nothing from a keyword", () => {
    expect(parseLengthPercentage("center", 200)).toBeNull();
  });
});
