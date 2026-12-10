import { describe, expect, it } from "vitest";
import type { CornerRadii } from "../types/index.ts";
import { mapRadius } from "./radius.ts";

const BOX = { width: 200, height: 100 };

function corners(overrides: Partial<CornerRadii> = {}): CornerRadii {
  return { topLeft: "0px", topRight: "0px", bottomRight: "0px", bottomLeft: "0px", ...overrides };
}

describe("mapRadius", () => {
  it("omits the radius of a square box", () => {
    expect(mapRadius(corners(), BOX)).toBeUndefined();
  });

  it("returns corners in top-left, top-right, bottom-right, bottom-left order", () => {
    const radii = corners({
      topLeft: "1px",
      topRight: "2px",
      bottomRight: "3px",
      bottomLeft: "4px",
    });

    expect(mapRadius(radii, BOX)).toEqual([1, 2, 3, 4]);
  });

  it("resolves a percentage against the box and keeps the smaller axis", () => {
    expect(mapRadius(corners({ topLeft: "10%" }), BOX)).toEqual([10, 0, 0, 0]);
  });

  it("uses the smaller radius of an elliptical corner", () => {
    expect(mapRadius(corners({ topLeft: "30px 12px" }), BOX)).toEqual([12, 0, 0, 0]);
  });

  it("limits a pill radius to half the shorter side", () => {
    expect(mapRadius(corners({ topLeft: "9999px" }), BOX)).toEqual([50, 0, 0, 0]);
  });
});
