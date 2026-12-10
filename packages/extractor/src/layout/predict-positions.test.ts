import type { AutoLayout } from "@markup2frame/schema/types";
import { describe, expect, it } from "vitest";
import type { AxisBox } from "../types/index.ts";
import { predictPositions } from "./predict-positions.ts";

const CONTENT: AxisBox = { primaryStart: 10, primarySize: 100, counterStart: 5, counterSize: 40 };

function autoLayout(overrides: Partial<AutoLayout> = {}): AutoLayout {
  return {
    mode: "HORIZONTAL",
    gap: 0,
    padding: [0, 0, 0, 0],
    primaryAlign: "MIN",
    counterAlign: "MIN",
    ...overrides,
  };
}

function child(primarySize: number, counterSize: number, counterStart = 0): AxisBox {
  return { primaryStart: 0, primarySize, counterStart, counterSize };
}

describe("predictPositions", () => {
  it("packs children from the start with the gap between them", () => {
    const positions = predictPositions(
      [child(20, 40), child(30, 40)],
      CONTENT,
      autoLayout({ gap: 8 }),
    );

    expect(positions).toEqual([
      { primary: 10, counter: 5 },
      { primary: 38, counter: 5 },
    ]);
  });

  it("centers children on both axes", () => {
    const layout = autoLayout({ primaryAlign: "CENTER", counterAlign: "CENTER" });

    expect(predictPositions([child(20, 10)], CONTENT, layout)).toEqual([
      { primary: 50, counter: 20 },
    ]);
  });

  it("packs children against the end", () => {
    const layout = autoLayout({ primaryAlign: "MAX", counterAlign: "MAX" });

    expect(predictPositions([child(20, 10)], CONTENT, layout)).toEqual([
      { primary: 90, counter: 35 },
    ]);
  });

  it("spreads children apart for space-between", () => {
    const layout = autoLayout({ primaryAlign: "SPACE_BETWEEN" });

    const positions = predictPositions(
      [child(20, 40), child(20, 40), child(20, 40)],
      CONTENT,
      layout,
    );

    expect(positions.map((position) => position.primary)).toEqual([10, 50, 90]);
  });

  it("keeps a single space-between child at the start", () => {
    const layout = autoLayout({ primaryAlign: "SPACE_BETWEEN" });

    expect(predictPositions([child(20, 40)], CONTENT, layout)[0]?.primary).toBe(10);
  });

  it("trusts the measured position on the counter axis for baseline alignment", () => {
    const layout = autoLayout({ counterAlign: "BASELINE" });

    expect(predictPositions([child(20, 10, 17)], CONTENT, layout)[0]?.counter).toBe(17);
  });

  it("starts a new line when a child does not fit", () => {
    const layout = autoLayout({ wrap: true, gap: 10, counterGap: 4 });

    const positions = predictPositions(
      [child(50, 20), child(40, 30), child(60, 10)],
      CONTENT,
      layout,
    );

    expect(positions).toEqual([
      { primary: 10, counter: 5 },
      { primary: 70, counter: 5 },
      { primary: 10, counter: 39 },
    ]);
  });
});
