import type { DesignTree } from "@markup2frame/schema/types";
import { describe, expect, it } from "vitest";
import { toolbarTree } from "../testing/trees.ts";
import { inspectTree } from "./tree-inspection.ts";

const TOOLBAR = 'n2 FRAME "header.toolbar" 40,40 400×44 layout=HORIZONTAL';
const BRAND = 'n4 TEXT "Brand" 16,12 37×20 text="Brand"';

function toolbarTreeWithWarnings(): DesignTree {
  return {
    ...toolbarTree(),
    warnings: [
      { code: "UNSUPPORTED_CSS", message: "filter: sepia(1)", nodeId: "n4" },
      { code: "FONT_FALLBACK", message: "Inter is not installed" },
    ],
  };
}

function linesOf(outline: string): string[] {
  return outline.split("\n");
}

describe("inspectTree", () => {
  it("outlines the layers with id, type, name, box, layout and text", () => {
    const lines = linesOf(inspectTree(toolbarTree(), { nodeId: null, depth: 2 }));

    expect(lines.slice(0, 4)).toEqual([
      'n1 FRAME "Fixture: flex layout" 0,0 1440×900',
      `  ${TOOLBAR}`,
      `    ${BRAND}`,
      '    n5 FRAME "nav.links" 293,12 91×20 layout=HORIZONTAL',
    ]);
    expect(lines.at(-1)).toBe("No warnings here.");
  });

  it("stops at the asked depth and says how much is inside", () => {
    const lines = linesOf(inspectTree(toolbarTree(), { nodeId: null, depth: 1 }));

    expect(lines[1]).toBe(`  ${TOOLBAR}`);
    expect(lines[2]).toMatch(/^ {4}… \d+ nodes inside$/);
    expect(lines).not.toContain(`    ${BRAND}`);
  });

  it("outlines only the asked layer and what is inside it", () => {
    const lines = linesOf(inspectTree(toolbarTree(), { nodeId: "n2", depth: 1 }));

    expect(lines.slice(0, 2)).toEqual([TOOLBAR, `  ${BRAND}`]);
    expect(lines.join("\n")).not.toContain("section.split");
  });

  it("shortens long text to one line", () => {
    const tree = toolbarTree();
    const toolbar = tree.roots[0]?.children[0];
    const brand = toolbar?.type === "FRAME" ? toolbar.children[0] : undefined;
    if (brand?.type !== "TEXT") {
      throw new Error("The fixture no longer starts with the toolbar's brand text.");
    }
    brand.characters = "A long\nlabel that keeps going well past the forty characters shown";

    const outline = inspectTree(tree, { nodeId: "n4", depth: 0 });

    expect(outline).toContain('text="A long label that keeps going well past …"');
  });

  it("lists every warning for the whole tree", () => {
    const outline = inspectTree(toolbarTreeWithWarnings(), { nodeId: null, depth: 0 });

    expect(outline).toContain(
      [
        "Warnings (2):",
        "- UNSUPPORTED_CSS: filter: sepia(1) (node n4)",
        "- FONT_FALLBACK: Inter is not installed",
      ].join("\n"),
    );
  });

  it("lists only the warnings that concern the asked layer", () => {
    const tree = toolbarTreeWithWarnings();

    const aboutTheToolbar = inspectTree(tree, { nodeId: "n2", depth: 0 });
    const aboutAnotherSection = inspectTree(tree, { nodeId: "n10", depth: 0 });

    expect(aboutTheToolbar).toContain("- UNSUPPORTED_CSS: filter: sepia(1) (node n4)");
    expect(aboutAnotherSection).not.toContain("UNSUPPORTED_CSS");
    expect(aboutAnotherSection).toContain("- FONT_FALLBACK: Inter is not installed");
  });

  it("says when the asked layer does not exist", () => {
    expect(inspectTree(toolbarTree(), { nodeId: "n999", depth: 3 })).toBe(
      'The tree has no node with the id "n999".',
    );
  });
});
