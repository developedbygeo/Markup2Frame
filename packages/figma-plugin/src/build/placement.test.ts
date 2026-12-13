import { describe, expect, it } from "vitest";
import { frame, text } from "../testing/tree-builders.ts";
import { placeChild } from "./placement.ts";

describe("placeChild", () => {
  it("positions a child by coordinates when the parent has no auto layout", () => {
    const child = frame({ x: 40, y: 60 });

    expect(placeChild(child, false)).toEqual({
      kind: "absolute",
      x: 40,
      y: 60,
      isInsideAutoLayout: false,
    });
  });

  it("lets auto layout position a child that is in the flow", () => {
    expect(placeChild(frame({ x: 40, y: 60 }), true)).toEqual({
      kind: "flow",
      fillsHorizontally: false,
      fillsVertically: false,
      grows: false,
    });
  });

  it("passes on which axes the child fills and whether it grows", () => {
    const child = text({ sizing: { h: "FILL", v: "HUG" }, layoutGrow: 1 });

    expect(placeChild(child, true)).toEqual({
      kind: "flow",
      fillsHorizontally: true,
      fillsVertically: false,
      grows: true,
    });
  });

  it("keeps an absolute child out of the flow of an auto layout parent", () => {
    const badge = frame({ x: 388, y: -4, layoutPositioning: "ABSOLUTE" });

    expect(placeChild(badge, true)).toEqual({
      kind: "absolute",
      x: 388,
      y: -4,
      isInsideAutoLayout: true,
    });
  });
});
