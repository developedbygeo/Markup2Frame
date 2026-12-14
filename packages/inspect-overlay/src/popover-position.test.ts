import { describe, expect, it } from "vitest";
import { placePopover } from "./popover-position.ts";

const viewport = { width: 800, height: 600 };
const popover = { width: 200, height: 80 };
const MARGIN = 8;

describe("placePopover", () => {
  it("sits below the layer, aligned with its left edge", () => {
    const target = { x: 100, y: 100, width: 300, height: 50 };

    expect(placePopover(target, popover, viewport, MARGIN)).toEqual({ x: 100, y: 158 });
  });

  it("moves above the layer when there is no room below", () => {
    const target = { x: 100, y: 500, width: 300, height: 80 };

    expect(placePopover(target, popover, viewport, MARGIN)).toEqual({ x: 100, y: 412 });
  });

  it("stays at the top of the view for a layer taller than the view", () => {
    const target = { x: 0, y: -200, width: 800, height: 2000 };

    expect(placePopover(target, popover, viewport, MARGIN)).toEqual({ x: 0, y: 8 });
  });

  it("stays inside the view horizontally", () => {
    const nearRightEdge = { x: 700, y: 100, width: 90, height: 50 };
    const scrolledOffLeft = { x: -50, y: 100, width: 90, height: 50 };

    expect(placePopover(nearRightEdge, popover, viewport, MARGIN).x).toBe(600);
    expect(placePopover(scrolledOffLeft, popover, viewport, MARGIN).x).toBe(0);
  });
});
