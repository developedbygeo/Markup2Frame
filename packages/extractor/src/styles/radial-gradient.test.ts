import { describe, expect, it } from "vitest";
import { parseRadialGradient } from "./radial-gradient.ts";

const WIDE = { width: 200, height: 100 };
const RED = { r: 1, g: 0, b: 0, a: 1 };
const BLUE = { r: 0, g: 0, b: 1, a: 1 };
const RED_TO_BLUE = "rgb(255, 0, 0), rgb(0, 0, 255)";

function transformOf(shape: string, box = WIDE) {
  const separator = shape === "" ? "" : ", ";
  return parseRadialGradient(`radial-gradient(${shape}${separator}${RED_TO_BLUE})`, box)?.transform;
}

describe("parseRadialGradient", () => {
  it("ignores other gradients", () => {
    expect(parseRadialGradient(`linear-gradient(${RED_TO_BLUE})`, WIDE)).toBeNull();
  });

  it("reads the stops", () => {
    expect(parseRadialGradient(`radial-gradient(${RED_TO_BLUE})`, WIDE)).toMatchObject({
      type: "GRADIENT_RADIAL",
      stops: [
        { pos: 0, color: RED },
        { pos: 1, color: BLUE },
      ],
    });
  });

  it("reaches the corners with a centred ellipse by default", () => {
    expect(transformOf("")).toEqual([
      [0.707107, 0, 0.146447],
      [0, 0.707107, 0.146447],
    ]);
  });

  it("fits an ellipse to the closest sides", () => {
    expect(transformOf("closest-side")).toEqual([
      [1, 0, 0],
      [0, 1, 0],
    ]);
  });

  it("keeps a circle round in a box that is not square", () => {
    expect(transformOf("circle closest-side")).toEqual([
      [2, 0, -0.5],
      [0, 1, 0],
    ]);
  });

  it("uses a single length as the radius of a circle", () => {
    expect(transformOf("50px at 0% 0%")).toEqual([
      [2, 0, 0.5],
      [0, 1, 0.5],
    ]);
  });

  it("uses two lengths as the radii of an ellipse", () => {
    expect(transformOf("100px 25px at 100px 50px")).toEqual([
      [1, 0, 0],
      [0, 2, -0.5],
    ]);
  });

  it("measures the farthest side from an off-centre position", () => {
    expect(transformOf("farthest-side at 25% 50%")).toEqual([
      [0.666667, 0, 0.333333],
      [0, 1, 0],
    ]);
  });

  it("understands a position measured from the far edge", () => {
    expect(transformOf("circle 50px at calc(100% - 50px) 50%")).toEqual([
      [2, 0, -1],
      [0, 1, 0],
    ]);
  });

  it("places pixel stops along the horizontal radius", () => {
    const gradient = parseRadialGradient(
      "radial-gradient(50px at 50% 50%, rgb(255, 0, 0) 10px, rgb(0, 0, 255) 100%)",
      WIDE,
    );

    expect(gradient?.stops.map((stop) => stop.pos)).toEqual([0.2, 1]);
  });

  it.each(["0px at 50% 50%", "closest-side at 0% 0%", "circle 10px 20px 30px"])(
    "gives up on the shape %s",
    (shape) => {
      expect(transformOf(shape)).toBeUndefined();
    },
  );
});
