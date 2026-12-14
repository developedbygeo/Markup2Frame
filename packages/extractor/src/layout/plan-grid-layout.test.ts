import { describe, expect, it } from "vitest";
import { box, gridContainer, layoutChild } from "../testing/layout-builders.ts";
import type { GridLayoutInput } from "../types/index.ts";
import { planGridLayout } from "./plan-grid-layout.ts";

const PADDING_20 = { top: 20, right: 20, bottom: 20, left: 20 };

function threeColumnGrid(overrides: Partial<GridLayoutInput> = {}): GridLayoutInput {
  return {
    frameSize: { width: 360, height: 150 },
    ownSizes: { width: "AUTO", height: "AUTO" },
    style: gridContainer({
      columnSizes: [100, 100, 100],
      rowSizes: [50, 50],
      columnTemplate: "repeat(3, 1fr)",
      rowTemplate: "none",
      columnGap: 10,
      rowGap: 10,
      padding: PADDING_20,
    }),
    children: [
      layoutChild("first", box(20, 20, 100, 50)),
      layoutChild("second", box(130, 20, 100, 50)),
      layoutChild("third", box(240, 20, 100, 50)),
      layoutChild("fourth", box(20, 80, 100, 50)),
    ],
    ...overrides,
  };
}

describe("planGridLayout", () => {
  it("maps the tracks, gaps and padding of a grid", () => {
    expect(planGridLayout(threeColumnGrid())).toMatchObject({
      plan: {
        layout: {
          mode: "GRID",
          gap: 10,
          counterGap: 10,
          padding: [20, 20, 20, 20],
          grid: {
            columns: [
              { type: "FLEX", value: 1 },
              { type: "FLEX", value: 1 },
              { type: "FLEX", value: 1 },
            ],
            rows: [
              { type: "FIXED", value: 50 },
              { type: "FIXED", value: 50 },
            ],
          },
        },
        sizing: { h: "FIXED", v: "FIXED" },
      },
    });
  });

  it("puts every child in the cell it was measured in", () => {
    const outcome = planGridLayout(threeColumnGrid());

    expect(outcome).toMatchObject({
      plan: {
        placements: [
          { id: "first", gridCell: { row: 0, column: 0 } },
          { id: "second", gridCell: { row: 0, column: 1 } },
          { id: "third", gridCell: { row: 0, column: 2 } },
          { id: "fourth", gridCell: { row: 1, column: 0 } },
        ],
      },
    });
  });

  it("lets children that stretch across their cell fill it", () => {
    const input = threeColumnGrid({ children: [layoutChild("card", box(20, 20, 100, 50))] });

    expect(planGridLayout(input)).toMatchObject({
      plan: { placements: [{ fillsHorizontally: true, fillsVertically: true, grows: false }] },
    });
  });

  it("keeps the size of a child that is smaller than its cell", () => {
    const input = threeColumnGrid({ children: [layoutChild("icon", box(20, 20, 24, 24))] });

    expect(planGridLayout(input)).toMatchObject({
      plan: { placements: [{ fillsHorizontally: false, fillsVertically: false }] },
    });
  });

  it("records how many tracks a child spans", () => {
    const input = threeColumnGrid({ children: [layoutChild("wide", box(20, 20, 210, 110))] });

    expect(planGridLayout(input)).toMatchObject({
      plan: { placements: [{ gridCell: { row: 0, column: 0, rowSpan: 2, columnSpan: 2 } }] },
    });
  });

  it("records where a child that does not fill its cell sits in it", () => {
    const input = threeColumnGrid({
      children: [
        layoutChild("centred", box(58, 33, 24, 24)),
        layoutChild("at the end", box(206, 46, 24, 24)),
      ],
    });

    expect(planGridLayout(input)).toMatchObject({
      plan: {
        placements: [
          { gridCell: { row: 0, column: 0, horizontalAlign: "CENTER", verticalAlign: "CENTER" } },
          { gridCell: { row: 0, column: 1, horizontalAlign: "MAX", verticalAlign: "MAX" } },
        ],
      },
    });
  });

  it("falls back when a child is pushed somewhere else inside its cell", () => {
    const input = threeColumnGrid({ children: [layoutChild("pushed", box(40, 20, 24, 24))] });

    expect(planGridLayout(input)).toEqual({
      fallbackReason: "a child is not at the start, centre or end of its cell",
    });
  });

  it("turns a grid with a single column into a column of auto layout", () => {
    const input: GridLayoutInput = {
      frameSize: { width: 200, height: 92 },
      ownSizes: { width: "AUTO", height: "AUTO" },
      style: gridContainer({ columnSizes: [200], rowSizes: [40, 40], rowGap: 12 }),
      children: [
        layoutChild("first", box(0, 0, 200, 40)),
        layoutChild("second", box(0, 52, 200, 40)),
      ],
    };

    expect(planGridLayout(input)).toMatchObject({
      plan: {
        layout: { mode: "VERTICAL", gap: 12 },
        sizing: { h: "FIXED", v: "HUG" },
        placements: [{ fillsHorizontally: true }, { fillsHorizontally: true }],
      },
    });
  });

  it("falls back when two children share a cell", () => {
    const input = threeColumnGrid({
      children: [
        layoutChild("under", box(20, 20, 100, 50)),
        layoutChild("over", box(20, 20, 100, 50)),
      ],
    });

    expect(planGridLayout(input)).toEqual({ fallbackReason: "two children share a grid cell" });
  });

  it("falls back when a child is positioned absolutely", () => {
    const badge = layoutChild("badge", box(300, 0, 20, 20), { isOutOfFlow: true });
    const input = threeColumnGrid({ children: [...threeColumnGrid().children, badge] });

    expect(planGridLayout(input)).toEqual({
      fallbackReason: "one of its children is positioned absolutely",
    });
  });

  it("falls back when the browser reports no tracks", () => {
    const input = threeColumnGrid({ style: gridContainer({ columnSizes: [], rowSizes: [50] }) });

    expect(planGridLayout(input)).toEqual({ fallbackReason: "its tracks could not be read" });
  });
});
