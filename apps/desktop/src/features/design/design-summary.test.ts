import type { DesignTree, FrameNode, Node, Warning } from "@markup2frame/schema/types";
import { describe, expect, it } from "vitest";
import { countLabel, summariseDesign } from "./design-summary";

function frame(id: string, name: string, children: Node[] = []): FrameNode {
  return { id, name, type: "FRAME", x: 0, y: 0, width: 10, height: 10, fills: [], children };
}

function treeWith(children: Node[], warnings: Warning[] = []): DesignTree {
  const root = {
    ...frame("n1", "Page", children),
    viewport: { width: 1440, height: 900, dpr: 1 as const },
  };
  return {
    version: "0.1.0",
    source: { kind: "html", capturedAt: "2026-12-11T09:00:00Z" },
    roots: [root],
    assets: {},
    fonts: [],
    warnings,
  };
}

describe("summariseDesign", () => {
  it("counts every node, including the page and nested ones", () => {
    const card = frame("n2", "div.card", [frame("n3", "span.dot"), frame("n4", "span.label")]);

    expect(summariseDesign(treeWith([card])).nodeCount).toBe(4);
  });

  it("names the node a warning belongs to and explains a known code", () => {
    const warning = { code: "ASSET_SKIPPED", message: "photo.png was left out.", nodeId: "n2" };

    const summary = summariseDesign(treeWith([frame("n2", "img.hero")], [warning]));

    expect(summary.warnings).toEqual([
      {
        code: "ASSET_SKIPPED",
        explanation: "An image could not be loaded and was replaced by a placeholder.",
        message: "photo.png was left out.",
        nodeId: "n2",
        nodeName: "img.hero",
      },
    ]);
  });

  it("keeps a warning that has no node or an unknown code", () => {
    const warnings = [
      { code: "TIMEOUT_PARTIAL", message: "The page did not finish loading." },
      { code: "SOMETHING_NEW", message: "Details.", nodeId: "n99" },
    ];

    const summary = summariseDesign(treeWith([], warnings));

    expect(summary.warnings.map((warning) => warning.nodeName)).toEqual([null, null]);
    expect(summary.warnings.map((warning) => warning.nodeId)).toEqual([null, null]);
    expect(summary.warnings[1]?.explanation).toBeNull();
  });
});

describe("countLabel", () => {
  it.each([
    [0, "0 warnings"],
    [1, "1 warning"],
    [2, "2 warnings"],
  ])("writes %d as %s", (count, label) => {
    expect(countLabel(count, "warning")).toBe(label);
  });
});
