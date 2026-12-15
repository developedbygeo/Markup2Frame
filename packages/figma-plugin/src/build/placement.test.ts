import { describe, expect, it } from "vitest";
import { frame, text } from "../testing/tree-builders.ts";
import type { FlowLayoutSpec, GridLayoutSpec } from "../types/index.ts";
import { placeChild } from "./placement.ts";

const NO_PADDING = { paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0 };
const ROW: FlowLayoutSpec = {
  mode: "HORIZONTAL",
  wraps: false,
  itemSpacing: 0,
  counterAxisSpacing: null,
  primaryAxisAlignItems: "MIN",
  counterAxisAlignItems: "MIN",
  hugsPrimaryAxis: false,
  hugsCounterAxis: false,
  ...NO_PADDING,
};
const GRID: GridLayoutSpec = {
  mode: "GRID",
  columns: [{ type: "FLEX", share: 1 }],
  rows: [{ type: "FIXED", size: 40 }],
  columnGap: 0,
  rowGap: 0,
  ...NO_PADDING,
};

describe("placeChild", () => {
  it("positions a child by coordinates when the parent has no auto layout", () => {
    const child = frame({ x: 40, y: 60 });

    expect(placeChild(child, null)).toEqual({
      kind: "absolute",
      x: 40,
      y: 60,
      isInsideAutoLayout: false,
      transform: null,
    });
  });

  it("lets auto layout position a child that is in the flow", () => {
    expect(placeChild(frame({ x: 40, y: 60 }), ROW)).toEqual({
      kind: "flow",
      rotation: 0,
      fillsHorizontally: false,
      fillsVertically: false,
      grows: false,
    });
  });

  it("passes on which axes the child fills and whether it grows", () => {
    const child = text({ sizing: { h: "FILL", v: "HUG" }, layoutGrow: 1 });

    expect(placeChild(child, ROW)).toEqual({
      kind: "flow",
      rotation: 0,
      fillsHorizontally: true,
      fillsVertically: false,
      grows: true,
    });
  });

  it("keeps an absolute child out of the flow of an auto layout parent", () => {
    const badge = frame({ x: 388, y: -4, layoutPositioning: "ABSOLUTE" });

    expect(placeChild(badge, ROW)).toEqual({
      kind: "absolute",
      x: 388,
      y: -4,
      isInsideAutoLayout: true,
      transform: null,
    });
  });

  it("turns a rotated child about its centre when it is placed by coordinates", () => {
    const tilted = frame({ x: 10, y: 20, width: 100, height: 40, rotation: 90 });

    expect(placeChild(tilted, null)).toMatchObject({
      kind: "absolute",
      transform: [
        [0, -1, 80],
        [1, 0, -10],
      ],
    });
  });

  it("passes the rotation on for a child that auto layout positions", () => {
    expect(placeChild(frame({ rotation: 90 }), ROW)).toMatchObject({ kind: "flow", rotation: -90 });
  });

  it("puts a child of a grid in its cell", () => {
    const card = frame({
      gridCell: { row: 1, column: 0, columnSpan: 2 },
      sizing: { h: "FILL", v: "FIXED" },
    });

    expect(placeChild(card, GRID)).toEqual({
      kind: "grid",
      row: 1,
      column: 0,
      rowSpan: 1,
      columnSpan: 2,
      horizontalAlign: "MIN",
      verticalAlign: "MIN",
      rotation: 0,
      fillsHorizontally: true,
      fillsVertically: false,
    });
  });

  it("passes on where a child sits inside its grid cell", () => {
    const icon = frame({
      gridCell: { row: 0, column: 0, horizontalAlign: "CENTER", verticalAlign: "MAX" },
    });

    expect(placeChild(icon, GRID)).toMatchObject({
      horizontalAlign: "CENTER",
      verticalAlign: "MAX",
    });
  });

  it("positions a child of a grid by coordinates when it has no cell", () => {
    expect(placeChild(frame({ x: 12, y: 8 }), GRID)).toEqual({
      kind: "absolute",
      x: 12,
      y: 8,
      isInsideAutoLayout: true,
      transform: null,
    });
  });
});
