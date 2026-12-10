import { describe, expect, it } from "vitest";
import type { RunStyle } from "../types/index.ts";
import { buildRuns } from "./runs.ts";

function runStyle(overrides: Partial<RunStyle> = {}): RunStyle {
  return {
    font: { family: "Arial", style: "Regular", weight: 400, fallbacks: [] },
    size: 16,
    lineHeight: { unit: "PIXELS", value: 24 },
    letterSpacing: { unit: "PIXELS", value: 0 },
    fills: [],
    ...overrides,
  };
}

describe("buildRuns", () => {
  it("merges neighbouring spans with the same style", () => {
    const spans = [
      { start: 0, end: 5 },
      { start: 5, end: 9 },
    ];

    const runs = buildRuns(spans, [runStyle(), runStyle()]);

    expect(runs).toHaveLength(1);
    expect(runs[0]).toMatchObject({ start: 0, end: 9 });
  });

  it("keeps spans with different styles apart", () => {
    const spans = [
      { start: 0, end: 5 },
      { start: 5, end: 9 },
    ];

    const runs = buildRuns(spans, [runStyle(), runStyle({ size: 20 })]);

    expect(runs.map((run) => [run.start, run.end, run.size])).toEqual([
      [0, 5, 16],
      [5, 9, 20],
    ]);
  });

  it("drops spans without characters", () => {
    const spans = [
      { start: 0, end: 5 },
      { start: 5, end: 5 },
    ];

    expect(buildRuns(spans, [runStyle(), runStyle({ size: 20 })])).toHaveLength(1);
  });
});
