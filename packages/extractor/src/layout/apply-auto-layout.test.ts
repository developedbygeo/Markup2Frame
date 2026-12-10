import type { FrameNode, TextNode } from "@markup2frame/schema/types";
import { describe, expect, it } from "vitest";
import type { AutoLayoutPlan, ChildPlacement } from "../types/index.ts";
import { applyAutoLayout } from "./apply-auto-layout.ts";

function frame(id: string, children: FrameNode["children"] = []): FrameNode {
  return { id, type: "FRAME", name: id, x: 0, y: 0, width: 100, height: 40, fills: [], children };
}

function wrappingText(id: string): TextNode {
  return {
    id,
    type: "TEXT",
    name: id,
    x: 0,
    y: 0,
    width: 100,
    height: 40,
    characters: "",
    autoResize: "HEIGHT",
    align: "LEFT",
    runs: [],
  };
}

function plan(mode: "HORIZONTAL" | "VERTICAL", placements: ChildPlacement[]): AutoLayoutPlan {
  return {
    layout: { mode, gap: 0, padding: [0, 0, 0, 0], primaryAlign: "MIN", counterAlign: "MIN" },
    sizing: { h: "FIXED", v: "HUG" },
    placements,
  };
}

function placement(id: string, overrides: Partial<ChildPlacement> = {}): ChildPlacement {
  return { id, isOutOfFlow: false, fillsPrimary: false, fillsCounter: false, ...overrides };
}

describe("applyAutoLayout", () => {
  it("sets the layout and sizing of the frame", () => {
    const parent = frame("parent");

    applyAutoLayout(parent, plan("HORIZONTAL", []));

    expect(parent).toMatchObject({
      layout: { mode: "HORIZONTAL" },
      sizing: { h: "FIXED", v: "HUG" },
    });
  });

  it("marks an out-of-flow child as absolute", () => {
    const parent = frame("parent", [frame("badge")]);

    applyAutoLayout(parent, plan("HORIZONTAL", [placement("badge", { isOutOfFlow: true })]));

    expect(parent.children[0]?.layoutPositioning).toBe("ABSOLUTE");
  });

  it("makes a growing child of a row fill horizontally", () => {
    const parent = frame("parent", [frame("growing")]);

    applyAutoLayout(parent, plan("HORIZONTAL", [placement("growing", { fillsPrimary: true })]));

    expect(parent.children[0]).toMatchObject({ layoutGrow: 1, sizing: { h: "FILL", v: "FIXED" } });
  });

  it("makes a stretched child of a column fill horizontally", () => {
    const parent = frame("parent", [frame("stretched")]);

    applyAutoLayout(parent, plan("VERTICAL", [placement("stretched", { fillsCounter: true })]));

    expect(parent.children[0]?.sizing).toEqual({ h: "FILL", v: "FIXED" });
  });

  it("keeps wrapping text hugging its height when it fills the width", () => {
    const parent = frame("parent", [wrappingText("paragraph")]);

    applyAutoLayout(parent, plan("VERTICAL", [placement("paragraph", { fillsCounter: true })]));

    expect(parent.children[0]?.sizing).toEqual({ h: "FILL", v: "HUG" });
  });

  it("leaves a child that neither fills nor floats untouched", () => {
    const parent = frame("parent", [frame("plain")]);

    applyAutoLayout(parent, plan("HORIZONTAL", [placement("plain")]));

    expect(parent.children[0]?.sizing).toBeUndefined();
  });
});
