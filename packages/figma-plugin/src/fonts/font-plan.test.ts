import { describe, expect, it } from "vitest";
import { INTER_FONTS } from "../testing/fake-figma.ts";
import { font, frame, run, text, treeWith } from "../testing/tree-builders.ts";
import { planFonts } from "./font-plan.ts";

const BOLD = font({ style: "Bold", weight: 700 });
const MISSING = font({ family: "Missing Sans", style: "Bold", weight: 700 });

describe("planFonts", () => {
  it("loads each font once, however many runs use it", () => {
    const tree = treeWith([
      text({ runs: [run({ font: BOLD }), run({ font: font() })] }),
      frame({ children: [text({ runs: [run({ font: BOLD })] })] }),
    ]);

    const plan = planFonts(tree, INTER_FONTS);

    expect(plan.fontsToLoad).toEqual([
      { family: "Inter", style: "Bold" },
      { family: "Inter", style: "Regular" },
    ]);
    expect(plan.warnings).toEqual([]);
  });

  it("warns once about a font that had to be replaced", () => {
    const tree = treeWith([
      text({ runs: [run({ font: MISSING })] }),
      text({ runs: [run({ font: MISSING })] }),
    ]);

    const plan = planFonts(tree, INTER_FONTS);

    expect(plan.warnings).toEqual([
      {
        code: "FONT_FALLBACK",
        message: '"Missing Sans Bold" is not available in Figma, so "Inter Bold" was used.',
        nodeId: null,
      },
    ]);
  });

  it("loads the replacement, not the missing font", () => {
    const plan = planFonts(treeWith([text({ runs: [run({ font: MISSING })] })]), INTER_FONTS);

    expect(plan.fontsToLoad).toEqual([{ family: "Inter", style: "Bold" }]);
    expect(plan.resolve(MISSING)).toEqual({ family: "Inter", style: "Bold" });
  });

  it("needs no fonts for a design without text", () => {
    expect(planFonts(treeWith([frame()]), INTER_FONTS).fontsToLoad).toEqual([]);
  });
});
