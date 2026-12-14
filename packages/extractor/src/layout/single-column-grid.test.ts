import { describe, expect, it } from "vitest";
import { box, gridContainer, layoutChild } from "../testing/layout-builders.ts";
import type { GridLayoutInput } from "../types/index.ts";
import { toColumnInput } from "./single-column-grid.ts";

function grid(columnSizes: number[]): GridLayoutInput {
  return {
    frameSize: { width: 200, height: 100 },
    ownSizes: { width: "AUTO", height: "AUTO" },
    style: gridContainer({
      columnSizes,
      rowSizes: [40, 40],
      rowGap: 12,
      justifyItems: "center",
      alignContent: "space-between",
    }),
    children: [layoutChild("only", box(0, 0, 200, 40), { justifySelf: "end", flexGrow: 1 })],
  };
}

describe("toColumnInput", () => {
  it("reads a grid with one column as a column of rows", () => {
    expect(toColumnInput(grid([200]))?.style).toMatchObject({
      display: "flex",
      flexDirection: "column",
      rowGap: 12,
      alignItems: "center",
      justifyContent: "space-between",
    });
  });

  it("uses the alignment along the row axis as the cross-axis alignment of each child", () => {
    expect(toColumnInput(grid([200]))?.children[0]?.hint).toMatchObject({
      alignSelf: "end",
      flexGrow: 0,
    });
  });

  it("leaves a grid with several columns alone", () => {
    expect(toColumnInput(grid([100, 100]))).toBeNull();
  });
});
