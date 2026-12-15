import { describe, expect, it } from "vitest";
import { classifyTransform, shiftThatKeepsTheCentre } from "./transform.ts";

describe("classifyTransform", () => {
  it("sees no transform", () => {
    expect(classifyTransform("none")).toEqual({ kind: "NONE" });
    expect(classifyTransform("matrix(1, 0, 0, 1, 0, 0)")).toEqual({ kind: "NONE" });
  });

  it("recognises a move", () => {
    expect(classifyTransform("matrix(1, 0, 0, 1, 12, -4)")).toEqual({ kind: "TRANSLATION" });
  });

  it("reads the clockwise angle of a rotation", () => {
    expect(classifyTransform("matrix(0.866025, 0.5, -0.5, 0.866025, 0, 0)")).toEqual({
      kind: "ROTATION",
      degrees: 30,
      translation: { x: 0, y: 0 },
    });
  });

  it("reads a half turn and a counterclockwise turn", () => {
    expect(classifyTransform("matrix(-1, 0, 0, -1, 0, 0)")).toMatchObject({ degrees: 180 });
    expect(classifyTransform("matrix(0, -1, 1, 0, 0, 0)")).toMatchObject({ degrees: -90 });
  });

  it("keeps the move that comes with a rotation", () => {
    expect(classifyTransform("matrix(0, 1, -1, 0, 10, 20)")).toEqual({
      kind: "ROTATION",
      degrees: 90,
      translation: { x: 10, y: 20 },
    });
  });

  it.each([
    "matrix(1.5, 0, 0, 1.5, 0, 0)",
    "matrix(1, 0, 0.5, 1, 0, 0)",
    "matrix(-1, 0, 0, 1, 0, 0)",
    "matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)",
  ])("treats %s as something other than a rotation", (cssTransform) => {
    expect(classifyTransform(cssTransform)).toEqual({ kind: "OTHER" });
  });
});

describe("shiftThatKeepsTheCentre", () => {
  it("needs no shift when the box turns about its own centre", () => {
    expect(shiftThatKeepsTheCentre({ x: 0, y: 0 }, 45, { x: 0, y: 0 })).toEqual({ x: 0, y: 0 });
  });

  it("moves the box to where turning about a corner carries its centre", () => {
    const shift = shiftThatKeepsTheCentre({ x: 50, y: 20 }, 90, { x: 0, y: 0 });

    expect(shift.x).toBeCloseTo(-70);
    expect(shift.y).toBeCloseTo(30);
  });

  it("adds the move that came with the rotation", () => {
    expect(shiftThatKeepsTheCentre({ x: 0, y: 0 }, 30, { x: 5, y: 7 })).toEqual({ x: 5, y: 7 });
  });
});
