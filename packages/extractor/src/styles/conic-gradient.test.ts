import { describe, expect, it } from "vitest";
import { parseConicGradient } from "./conic-gradient.ts";

const SQUARE = { width: 100, height: 100 };
const WIDE = { width: 200, height: 100 };
const RED_TO_BLUE = "rgb(255, 0, 0), rgb(0, 0, 255)";

describe("parseConicGradient", () => {
  it("ignores other gradients", () => {
    expect(parseConicGradient(`radial-gradient(${RED_TO_BLUE})`, SQUARE)).toBeNull();
  });

  it("starts at the top and turns clockwise", () => {
    expect(parseConicGradient(`conic-gradient(${RED_TO_BLUE})`, SQUARE)).toMatchObject({
      type: "GRADIENT_ANGULAR",
      transform: [
        [0, -1, 1],
        [1, 0, 0],
      ],
    });
  });

  it("starts at the right after a quarter turn", () => {
    const gradient = parseConicGradient(`conic-gradient(from 90deg, ${RED_TO_BLUE})`, SQUARE);

    expect(gradient?.transform).toEqual([
      [1, 0, 0],
      [0, 1, 0],
    ]);
  });

  it("keeps angles true in a box that is not square", () => {
    const gradient = parseConicGradient(`conic-gradient(from 90deg, ${RED_TO_BLUE})`, WIDE);

    expect(gradient?.transform).toEqual([
      [1, 0, 0],
      [0, 0.5, 0.25],
    ]);
  });

  it("turns around the given position", () => {
    const gradient = parseConicGradient(
      `conic-gradient(from 90deg at 25% 75%, ${RED_TO_BLUE})`,
      SQUARE,
    );

    expect(gradient?.transform).toEqual([
      [1, 0, 0.25],
      [0, 1, -0.25],
    ]);
  });

  it("places stops by angle or by share of the turn", () => {
    const gradient = parseConicGradient(
      "conic-gradient(rgb(255, 0, 0) 0deg, rgb(0, 255, 0) 90deg, rgb(0, 0, 255) 50%, rgb(255, 0, 0))",
      SQUARE,
    );

    expect(gradient?.stops.map((stop) => stop.pos)).toEqual([0, 0.25, 0.5, 1]);
  });

  it("gives up on a start it cannot read", () => {
    expect(parseConicGradient(`conic-gradient(from north, ${RED_TO_BLUE})`, SQUARE)).toBeNull();
  });
});
