import type { AutoLayout } from "@markup2frame/schema/types";
import { describe, expect, it } from "vitest";
import { buildContext, frame, WHITE } from "../testing/tree-builders.ts";
import { toFrameSpec } from "./frame-spec.ts";

function layout(overrides: Partial<AutoLayout> = {}): AutoLayout {
  return {
    mode: "HORIZONTAL",
    gap: 8,
    padding: [12, 20, 12, 20],
    primaryAlign: "CENTER",
    counterAlign: "CENTER",
    ...overrides,
  };
}

describe("toFrameSpec", () => {
  it("carries over the box, visibility and clipping", () => {
    const node = frame({
      name: "div.card",
      width: 320,
      height: 200,
      opacity: 0.5,
      clipsContent: true,
    });

    expect(toFrameSpec(node, buildContext())).toMatchObject({
      name: "div.card",
      width: 320,
      height: 200,
      opacity: 0.5,
      isVisible: true,
      clipsContent: true,
      autoLayout: null,
    });
  });

  it("splits stroke weights and corner radii into their sides and corners", () => {
    const node = frame({
      radius: [1, 2, 3, 4],
      strokes: {
        paints: [{ type: "SOLID", color: WHITE }],
        weights: [1, 0, 4, 0],
        align: "INSIDE",
        dash: [4, 4],
      },
    });

    expect(toFrameSpec(node, buildContext())).toMatchObject({
      corners: { topLeft: 1, topRight: 2, bottomRight: 3, bottomLeft: 4 },
      stroke: { top: 1, right: 0, bottom: 4, left: 0, align: "INSIDE", dashPattern: [4, 4] },
    });
  });

  it("has no stroke or corners when the node has none", () => {
    expect(toFrameSpec(frame(), buildContext())).toMatchObject({ stroke: null, corners: null });
  });

  it("maps a hugging row to auto layout", () => {
    const node = frame({ layout: layout(), sizing: { h: "HUG", v: "FIXED" } });

    expect(toFrameSpec(node, buildContext()).autoLayout).toEqual({
      mode: "HORIZONTAL",
      wraps: false,
      itemSpacing: 8,
      counterAxisSpacing: null,
      paddingTop: 12,
      paddingRight: 20,
      paddingBottom: 12,
      paddingLeft: 20,
      primaryAxisAlignItems: "CENTER",
      counterAxisAlignItems: "CENTER",
      hugsPrimaryAxis: true,
      hugsCounterAxis: false,
    });
  });

  it("turns screen axes into layout axes for a column", () => {
    const node = frame({ layout: layout({ mode: "VERTICAL" }), sizing: { h: "FIXED", v: "HUG" } });

    expect(toFrameSpec(node, buildContext()).autoLayout).toMatchObject({
      hugsPrimaryAxis: true,
      hugsCounterAxis: false,
    });
  });

  it("keeps the gap between the lines of a wrapping row", () => {
    const node = frame({ layout: layout({ wrap: true, counterGap: 12 }) });

    expect(toFrameSpec(node, buildContext()).autoLayout).toMatchObject({
      wraps: true,
      counterAxisSpacing: 12,
    });
  });

  it("uses top alignment where Figma has no baseline alignment", () => {
    const node = frame({ layout: layout({ mode: "VERTICAL", counterAlign: "BASELINE" }) });

    expect(toFrameSpec(node, buildContext()).autoLayout).toMatchObject({
      counterAxisAlignItems: "MIN",
    });
  });

  it("maps the tracks and gaps of a grid", () => {
    const grid = {
      columns: [
        { type: "FIXED" as const, value: 160 },
        { type: "FLEX" as const, value: 2 },
      ],
      rows: [{ type: "HUG" as const }],
    };
    const node = frame({
      layout: layout({ mode: "GRID", gap: 12, counterGap: 8, padding: [1, 2, 3, 4], grid }),
    });

    expect(toFrameSpec(node, buildContext()).autoLayout).toEqual({
      mode: "GRID",
      columns: [
        { type: "FIXED", size: 160 },
        { type: "FLEX", share: 2 },
      ],
      rows: [{ type: "HUG" }],
      columnGap: 12,
      rowGap: 8,
      paddingTop: 1,
      paddingRight: 2,
      paddingBottom: 3,
      paddingLeft: 4,
    });
  });

  it("keeps fixed positions for a grid without tracks and warns about it", () => {
    const context = buildContext();
    const node = frame({ id: "grid", layout: layout({ mode: "GRID" }) });

    expect(toFrameSpec(node, context).autoLayout).toBeNull();
    expect(context.warnings).toMatchObject([{ code: "GRID_FALLBACK_ABSOLUTE", nodeId: "grid" }]);
  });
});
