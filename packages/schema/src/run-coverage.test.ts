import { describe, expect, it } from "vitest";
import { findRunCoverageProblem } from "./run-coverage.ts";

describe("findRunCoverageProblem", () => {
  it("accepts runs that cover the text back to back", () => {
    const runs = [
      { start: 0, end: 4 },
      { start: 4, end: 10 },
    ];

    expect(findRunCoverageProblem(10, runs)).toBeNull();
  });

  it("accepts empty text without runs", () => {
    expect(findRunCoverageProblem(0, [])).toBeNull();
  });

  it("reports the run that leaves a gap", () => {
    const runs = [
      { start: 0, end: 4 },
      { start: 6, end: 10 },
    ];

    expect(findRunCoverageProblem(10, runs)).toMatchObject({ runIndex: 1 });
  });

  it("reports the run that overlaps the previous one", () => {
    const runs = [
      { start: 0, end: 6 },
      { start: 4, end: 10 },
    ];

    expect(findRunCoverageProblem(10, runs)).toMatchObject({ runIndex: 1 });
  });

  it("reports an empty run", () => {
    expect(findRunCoverageProblem(0, [{ start: 0, end: 0 }])).toMatchObject({ runIndex: 0 });
  });

  it("reports runs that stop before the end of the text", () => {
    expect(findRunCoverageProblem(10, [{ start: 0, end: 4 }])).toEqual({
      message: "runs end at 4 but the text has 10 characters",
    });
  });
});
