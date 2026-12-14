import type {
  DesignTree,
  FrameNode,
  Node,
  RootFrame,
  TextNode,
  Warning,
} from "@markup2frame/schema/types";
import { describe, expect, it } from "vitest";
import { inspectViewports } from "./inspected-nodes";

const BLACK = { r: 0, g: 0, b: 0, a: 1 };

function frame(id: string, overrides: Partial<FrameNode> = {}): FrameNode {
  return {
    id,
    type: "FRAME",
    name: id,
    x: 0,
    y: 0,
    width: 100,
    height: 50,
    fills: [],
    children: [],
    ...overrides,
  };
}

function text(id: string, overrides: Partial<TextNode> = {}): TextNode {
  return {
    id,
    type: "TEXT",
    name: id,
    x: 0,
    y: 0,
    width: 80,
    height: 20,
    characters: "Plans",
    autoResize: "WIDTH_AND_HEIGHT",
    align: "LEFT",
    runs: [
      {
        start: 0,
        end: 5,
        size: 32,
        font: { family: "Arial", style: "Bold", weight: 700, fallbacks: [] },
        lineHeight: { unit: "PIXELS", value: 40 },
        letterSpacing: { unit: "PIXELS", value: 0 },
        fills: [{ type: "SOLID", color: BLACK }],
      },
    ],
    ...overrides,
  };
}

function root(id: string, viewportWidth: number, children: Node[]): RootFrame {
  return {
    ...frame(id, { width: viewportWidth, height: 900, children }),
    viewport: { width: viewportWidth, height: 900, dpr: 1 },
  };
}

function tree(roots: RootFrame[], warnings: Warning[] = []): DesignTree {
  return {
    version: "0.1.0",
    source: { kind: "html", capturedAt: "2026-12-14T09:00:00Z" },
    roots,
    assets: {},
    fonts: [],
    warnings,
  };
}

describe("inspectViewports", () => {
  it("places every layer on the page, parents before their children", () => {
    const title = text("title", { x: 16, y: 12 });
    const card = frame("card", { x: 40, y: 100, children: [title] });

    const [viewport] = inspectViewports(tree([root("page", 1440, [card])]));

    expect(viewport?.nodes.map(({ id, x, y }) => ({ id, x, y }))).toEqual([
      { id: "page", x: 0, y: 0 },
      { id: "card", x: 40, y: 100 },
      { id: "title", x: 56, y: 112 },
    ]);
  });

  it("keeps the layers of each viewport width apart", () => {
    const viewports = inspectViewports(
      tree([root("w1440-n1", 1440, [frame("w1440-n2")]), root("w390-n1", 390, [])]),
    );

    expect(viewports.map(({ viewportWidth, nodes }) => [viewportWidth, nodes.length])).toEqual([
      [1440, 2],
      [390, 1],
    ]);
  });

  it("describes a frame by its size, auto layout and sizing", () => {
    const row = frame("row", {
      width: 320.4,
      height: 52,
      sizing: { h: "FILL", v: "HUG" },
      layout: {
        mode: "HORIZONTAL",
        gap: 24,
        wrap: true,
        padding: [0, 0, 0, 0],
        primaryAlign: "MIN",
        counterAlign: "MIN",
      },
      children: [frame("item")],
    });

    const [viewport] = inspectViewports(tree([root("page", 1440, [row])]));

    expect(viewport?.nodes[1]).toMatchObject({
      kind: "Frame",
      name: "row",
      details: [
        "320 × 52",
        "Width fill, height hug in auto layout",
        "Auto layout: horizontal, gap 24, wraps",
      ],
    });
    expect(viewport?.nodes[2]?.details).toEqual(["100 × 50", "No children"]);
  });

  it("says when a frame's children keep their positions", () => {
    const stack = frame("stack", { children: [frame("item")] });

    const [viewport] = inspectViewports(tree([root("page", 1440, [stack])]));

    expect(viewport?.nodes[1]?.details).toContain("No auto layout: children keep their positions");
  });

  it("describes text by its first font", () => {
    const [viewport] = inspectViewports(tree([root("page", 1440, [text("title")])]));

    expect(viewport?.nodes[1]).toMatchObject({
      kind: "Text",
      details: ["80 × 20", "Arial Bold, 32 px"],
    });
  });

  it("attaches each warning to its layer", () => {
    const warnings = [
      { code: "UNSUPPORTED_CSS", message: "transform", nodeId: "card" },
      { code: "ASSET_SKIPPED", message: "photo.png", nodeId: "card" },
      { code: "TIMEOUT_PARTIAL", message: "The page did not finish loading." },
    ];

    const [viewport] = inspectViewports(tree([root("page", 1440, [frame("card")])], warnings));

    expect(viewport?.nodes.map((node) => node.warnings)).toEqual([
      [],
      ["UNSUPPORTED_CSS: transform", "ASSET_SKIPPED: photo.png"],
    ]);
  });
});
