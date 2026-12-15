import { describe, expect, it } from "vitest";
import type { PlacementAnchor } from "../types/index.ts";
import { boundsOf, planRootPositions } from "./root-positions.ts";

const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 1200 };
const AT_CENTER: PlacementAnchor = { kind: "CENTER", center: { x: 0, y: 0 } };

describe("planRootPositions", () => {
  it("centres a row of new roots on the anchor", () => {
    expect(planRootPositions([DESKTOP, MOBILE], [null, null], AT_CENTER)).toEqual([
      { x: -965, y: -600 },
      { x: 575, y: -600 },
    ]);
  });

  it("starts the row to the right of what is selected", () => {
    const beside: PlacementAnchor = {
      kind: "BESIDE",
      bounds: { x: 200, y: 50, width: 300, height: 400 },
    };

    expect(planRootPositions([DESKTOP, MOBILE], [null, null], beside)).toEqual([
      { x: 600, y: 50 },
      { x: 2140, y: 50 },
    ]);
  });

  it("puts a root where its previous import was", () => {
    const previous = { x: 5000, y: -300 };

    expect(planRootPositions([DESKTOP], [previous], AT_CENTER)).toEqual([previous]);
  });

  it("centres only the roots that were not imported before", () => {
    const previous = { x: 5000, y: -300 };

    expect(planRootPositions([DESKTOP, MOBILE], [previous, null], AT_CENTER)).toEqual([
      previous,
      { x: -195, y: -600 },
    ]);
  });
});

describe("boundsOf", () => {
  it("covers every box", () => {
    const boxes = [
      { x: 0, y: 10, width: 100, height: 50 },
      { x: 150, y: -20, width: 50, height: 40 },
    ];

    expect(boundsOf(boxes)).toEqual({ x: 0, y: -20, width: 200, height: 80 });
  });

  it("has no bounds without boxes", () => {
    expect(boundsOf([])).toBeNull();
  });
});
