import { describe, expect, it } from "vitest";
import {
  hasArea,
  insetBox,
  relativeTo,
  rotatedBounds,
  roundToHundredths,
  unionOf,
} from "./geometry.ts";

describe("roundToHundredths", () => {
  it("rounds to two decimals", () => {
    expect(roundToHundredths(84.4689)).toBe(84.47);
  });

  it("never returns negative zero", () => {
    expect(Object.is(roundToHundredths(-0.001), 0)).toBe(true);
  });
});

describe("relativeTo", () => {
  it("moves a box into the coordinate space of its parent", () => {
    const box = { x: 60, y: 52, width: 10, height: 20 };

    expect(relativeTo(box, { x: 40, y: 40 })).toEqual({ x: 20, y: 12, width: 10, height: 20 });
  });
});

describe("hasArea", () => {
  it("rejects a box without height", () => {
    expect(hasArea({ x: 0, y: 0, width: 10, height: 0 })).toBe(false);
  });
});

describe("unionOf", () => {
  it("returns null without boxes", () => {
    expect(unionOf([])).toBeNull();
  });

  it("covers every box", () => {
    const boxes = [
      { x: 10, y: 10, width: 20, height: 5 },
      { x: 0, y: 12, width: 15, height: 10 },
    ];

    expect(unionOf(boxes)).toEqual({ x: 0, y: 10, width: 30, height: 12 });
  });
});

describe("insetBox", () => {
  it("shrinks the box by each edge", () => {
    const box = { x: 0, y: 0, width: 100, height: 50 };
    const insets = { top: 1, right: 2, bottom: 3, left: 4 };

    expect(insetBox(box, insets)).toEqual({ x: 4, y: 1, width: 94, height: 46 });
  });
});

describe("rotatedBounds", () => {
  const box = { x: 10, y: 20, width: 100, height: 40 };

  it("swaps width and height after a quarter turn about the centre", () => {
    expect(rotatedBounds(box, 90)).toEqual({ x: 40, y: -10, width: 40, height: 100 });
  });

  it("keeps the box after a half turn", () => {
    expect(rotatedBounds(box, 180)).toEqual(box);
  });

  it("grows to hold a box turned by 45 degrees", () => {
    expect(rotatedBounds({ x: 0, y: 0, width: 100, height: 100 }, 45)).toEqual({
      x: -20.71,
      y: -20.71,
      width: 141.42,
      height: 141.42,
    });
  });
});
