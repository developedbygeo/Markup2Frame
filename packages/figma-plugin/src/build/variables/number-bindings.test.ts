import { describe, expect, it } from "vitest";
import { frame, rect } from "../../testing/tree-builders.ts";
import type { VariableLookup } from "../../types/index.ts";
import { bindNumbers } from "./number-bindings.ts";

const byValue: VariableLookup = {
  colorVariableId: () => null,
  numberVariableId: (value, purpose) => (value > 0 ? `${purpose}:${value}` : null),
};

function layout(overrides = {}) {
  return {
    mode: "HORIZONTAL" as const,
    gap: 12,
    padding: [16, 24, 16, 24] as [number, number, number, number],
    primaryAlign: "MIN" as const,
    counterAlign: "MIN" as const,
    ...overrides,
  };
}

describe("bindNumbers", () => {
  it("binds every corner of a rounded box", () => {
    expect(bindNumbers(rect({ radius: [8, 8, 0, 0] }), byValue)).toEqual([
      { field: "topLeftRadius", variableId: "RADIUS:8" },
      { field: "topRightRadius", variableId: "RADIUS:8" },
    ]);
  });

  it("binds the padding and the gap of an auto layout frame", () => {
    expect(bindNumbers(frame({ layout: layout() }), byValue)).toEqual([
      { field: "paddingTop", variableId: "SPACING:16" },
      { field: "paddingRight", variableId: "SPACING:24" },
      { field: "paddingBottom", variableId: "SPACING:16" },
      { field: "paddingLeft", variableId: "SPACING:24" },
      { field: "itemSpacing", variableId: "SPACING:12" },
    ]);
  });

  it("leaves the gap alone when the children are spread out", () => {
    const spread = frame({
      layout: layout({ primaryAlign: "SPACE_BETWEEN", padding: [0, 0, 0, 0] }),
    });

    expect(bindNumbers(spread, byValue)).toEqual([]);
  });

  it("binds the gap between the lines of a wrapping row", () => {
    const wrapping = frame({
      layout: layout({ wrap: true, counterGap: 20, padding: [0, 0, 0, 0] }),
    });

    expect(bindNumbers(wrapping, byValue)).toEqual([
      { field: "itemSpacing", variableId: "SPACING:12" },
      { field: "counterAxisSpacing", variableId: "SPACING:20" },
    ]);
  });

  it("binds both gaps of a grid", () => {
    const grid = frame({
      layout: layout({ mode: "GRID", counterGap: 20, padding: [0, 0, 0, 0] }),
    });

    expect(bindNumbers(grid, byValue)).toEqual([
      { field: "gridColumnGap", variableId: "SPACING:12" },
      { field: "gridRowGap", variableId: "SPACING:20" },
    ]);
  });

  it("binds nothing on a frame without auto layout or corners", () => {
    expect(bindNumbers(frame(), byValue)).toEqual([]);
  });
});
