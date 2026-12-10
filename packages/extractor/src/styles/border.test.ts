import { describe, expect, it } from "vitest";
import type { BorderSide, BorderSides } from "../types/index.ts";
import { mapBorder } from "./border.ts";

const BLACK = { r: 0, g: 0, b: 0, a: 1 };
const NO_BORDER: BorderSide = { width: "0px", style: "none", color: "rgb(0, 0, 0)" };

function side(overrides: Partial<BorderSide> = {}): BorderSide {
  return { width: "1px", style: "solid", color: "rgb(0, 0, 0)", ...overrides };
}

function sides(overrides: Partial<BorderSides> = {}): BorderSides {
  return { top: NO_BORDER, right: NO_BORDER, bottom: NO_BORDER, left: NO_BORDER, ...overrides };
}

function allSides(borderSide: BorderSide): BorderSides {
  return { top: borderSide, right: borderSide, bottom: borderSide, left: borderSide };
}

describe("mapBorder", () => {
  it("omits the stroke when no side is drawn", () => {
    expect(mapBorder(sides())).toEqual({ value: undefined, unsupported: [] });
  });

  it("maps a uniform border to an inside stroke", () => {
    expect(mapBorder(allSides(side({ width: "2px" })))).toEqual({
      value: { paints: [{ type: "SOLID", color: BLACK }], weights: [2, 2, 2, 2], align: "INSIDE" },
      unsupported: [],
    });
  });

  it("keeps per-side weights in top, right, bottom, left order", () => {
    const border = sides({ top: side({ width: "1px" }), left: side({ width: "4px" }) });

    expect(mapBorder(border).value?.weights).toEqual([1, 0, 0, 4]);
  });

  it("ignores a side with a transparent color", () => {
    const border = sides({ top: side({ color: "rgba(0, 0, 0, 0)" }), bottom: side() });

    expect(mapBorder(border).value?.weights).toEqual([0, 0, 1, 0]);
  });

  it("turns a dashed border into a dash pattern", () => {
    const border = allSides(side({ width: "2px", style: "dashed" }));

    expect(mapBorder(border).value?.dash).toEqual([4, 4]);
  });

  it("turns a dotted border into dots as long as the border is thick", () => {
    const border = allSides(side({ width: "3px", style: "dotted" }));

    expect(mapBorder(border).value?.dash).toEqual([3, 3]);
  });

  it("reports colors that differ per side", () => {
    const border = sides({ top: side(), bottom: side({ color: "rgb(255, 0, 0)" }) });

    expect(mapBorder(border).unsupported).toEqual(["border colors differ per side"]);
  });

  it("reports a style Figma cannot draw", () => {
    const border = allSides(side({ style: "double" }));

    expect(mapBorder(border).unsupported).toEqual(["border-style: double"]);
  });
});
