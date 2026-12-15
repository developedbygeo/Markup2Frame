import { describe, expect, it } from "vitest";
import { frame } from "../testing/tree-builders.ts";
import { figmaRotationOf, transformAboutCentre } from "./rotation.ts";

describe("figmaRotationOf", () => {
  it("turns the other way round than CSS", () => {
    expect(figmaRotationOf(frame({ rotation: 30 }))).toBe(-30);
  });

  it("is zero for a node that is not rotated", () => {
    expect(figmaRotationOf(frame())).toBe(0);
  });
});

describe("transformAboutCentre", () => {
  it("needs no transform for a node that is not rotated", () => {
    expect(transformAboutCentre(frame({ x: 10, y: 20 }))).toBeNull();
  });

  it("keeps the centre of a quarter-turned node where it was", () => {
    const node = frame({ x: 10, y: 20, width: 100, height: 40, rotation: 90 });

    expect(transformAboutCentre(node)).toEqual([
      [0, -1, 80],
      [1, 0, -10],
    ]);
  });

  it("puts the corner of a half-turned node at the opposite corner", () => {
    const node = frame({ x: 0, y: 0, width: 100, height: 40, rotation: 180 });

    expect(transformAboutCentre(node)).toEqual([
      [-1, 0, 100],
      [0, -1, 40],
    ]);
  });
});
