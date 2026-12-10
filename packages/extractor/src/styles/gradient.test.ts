import { describe, expect, it } from "vitest";
import { parseLinearGradient } from "./gradient.ts";

const SQUARE = { width: 100, height: 100 };
const WIDE = { width: 200, height: 100 };
const RED = { r: 1, g: 0, b: 0, a: 1 };
const BLUE = { r: 0, g: 0, b: 1, a: 1 };
const RED_TO_BLUE = "rgb(255, 0, 0), rgb(0, 0, 255)";

function positionsOf(cssGradient: string, box = SQUARE): number[] | undefined {
  return parseLinearGradient(cssGradient, box)?.stops.map((stop) => stop.pos);
}

describe("parseLinearGradient", () => {
  it("places unpositioned stops at the start and the end", () => {
    expect(parseLinearGradient(`linear-gradient(${RED_TO_BLUE})`, SQUARE)?.stops).toEqual([
      { pos: 0, color: RED },
      { pos: 1, color: BLUE },
    ]);
  });

  it("uses the identity transform for a left to right gradient", () => {
    const gradient = parseLinearGradient(`linear-gradient(to right, ${RED_TO_BLUE})`, SQUARE);

    expect(gradient?.transform).toEqual([
      [1, 0, 0],
      [0, 1, 0],
    ]);
  });

  it("keeps the identity transform for a left to right gradient on a wide box", () => {
    const gradient = parseLinearGradient(`linear-gradient(to right, ${RED_TO_BLUE})`, WIDE);

    expect(gradient?.transform).toEqual([
      [1, 0, 0],
      [0, 1, 0],
    ]);
  });

  it("runs top to bottom by default", () => {
    const gradient = parseLinearGradient(`linear-gradient(${RED_TO_BLUE})`, SQUARE);

    expect(gradient?.transform).toEqual([
      [0, 1, 0],
      [-1, 0, 1],
    ]);
  });

  it("treats 90deg the same as to right", () => {
    const fromAngle = parseLinearGradient(`linear-gradient(90deg, ${RED_TO_BLUE})`, WIDE);
    const fromKeyword = parseLinearGradient(`linear-gradient(to right, ${RED_TO_BLUE})`, WIDE);

    expect(fromAngle).toEqual(fromKeyword);
  });

  it("points a corner gradient at the corner of a square", () => {
    const toCorner = parseLinearGradient(`linear-gradient(to top right, ${RED_TO_BLUE})`, SQUARE);
    const fromAngle = parseLinearGradient(`linear-gradient(45deg, ${RED_TO_BLUE})`, SQUARE);

    expect(toCorner).toEqual(fromAngle);
  });

  it("reads percentage positions", () => {
    expect(positionsOf("linear-gradient(rgb(0, 0, 0) 20%, rgb(255, 255, 255) 80%)")).toEqual([
      0.2, 0.8,
    ]);
  });

  it("resolves pixel positions against the gradient line", () => {
    expect(
      positionsOf("linear-gradient(to right, rgb(0, 0, 0) 50px, rgb(255, 255, 255))", WIDE),
    ).toEqual([0.25, 1]);
  });

  it("spreads unpositioned stops evenly between their neighbours", () => {
    const cssGradient =
      "linear-gradient(rgb(0, 0, 0), rgb(1, 1, 1), rgb(2, 2, 2), rgb(3, 3, 3) 90%)";

    expect(positionsOf(cssGradient)).toEqual([0, 0.3, 0.6, 0.9]);
  });

  it("turns a stop with two positions into two stops", () => {
    expect(positionsOf("linear-gradient(rgb(0, 0, 0) 10% 40%, rgb(255, 255, 255))")).toEqual([
      0.1, 0.4, 1,
    ]);
  });

  it("never lets a stop come before the previous one", () => {
    expect(positionsOf("linear-gradient(rgb(0, 0, 0) 60%, rgb(255, 255, 255) 40%)")).toEqual([
      0.6, 0.6,
    ]);
  });

  it.each([
    "radial-gradient(rgb(0, 0, 0), rgb(255, 255, 255))",
    "linear-gradient(rgb(0, 0, 0))",
    "linear-gradient(oklch(0.5 0.1 200), rgb(0, 0, 0))",
  ])("returns null for %s", (cssGradient) => {
    expect(parseLinearGradient(cssGradient, SQUARE)).toBeNull();
  });

  it("returns null for a box without area", () => {
    const emptyBox = { width: 0, height: 0 };

    expect(parseLinearGradient(`linear-gradient(${RED_TO_BLUE})`, emptyBox)).toBeNull();
  });
});
