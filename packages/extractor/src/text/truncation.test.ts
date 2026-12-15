import { describe, expect, it } from "vitest";
import type { TruncationStyle } from "../types/index.ts";
import { maxLinesOf, truncateTextBox } from "./truncation.ts";

function style(overrides: Partial<TruncationStyle> = {}): TruncationStyle {
  return {
    textOverflow: "clip",
    whiteSpace: "normal",
    overflowX: "hidden",
    lineClamp: "none",
    ...overrides,
  };
}

describe("maxLinesOf", () => {
  it("does not limit ordinary text", () => {
    expect(maxLinesOf(style())).toBeNull();
  });

  it("limits a single line that ends with an ellipsis", () => {
    expect(maxLinesOf(style({ textOverflow: "ellipsis", whiteSpace: "nowrap" }))).toBe(1);
  });

  it("ignores an ellipsis on text that is allowed to wrap", () => {
    expect(maxLinesOf(style({ textOverflow: "ellipsis" }))).toBeNull();
  });

  it("reads the number of clamped lines", () => {
    expect(maxLinesOf(style({ lineClamp: "3" }))).toBe(3);
  });

  it("ignores both when the overflow stays visible", () => {
    const visible = style({ overflowX: "visible", lineClamp: "2", textOverflow: "ellipsis" });

    expect(maxLinesOf(visible)).toBeNull();
  });
});

describe("truncateTextBox", () => {
  const content = { x: 8, y: 100, width: 120, height: 40 };

  it("cuts the box down to the lines that stay visible", () => {
    const measured = { box: { x: 8, y: 100, width: 120, height: 120 }, lineCount: 6 };

    expect(truncateTextBox(measured, 2, content)).toEqual({
      box: { x: 8, y: 100, width: 120, height: 40 },
      lineCount: 2,
    });
  });

  it("narrows a single overflowing line to the width of its container", () => {
    const measured = { box: { x: 8, y: 100, width: 275, height: 20 }, lineCount: 1 };

    expect(truncateTextBox(measured, 1, content).box).toEqual({
      x: 8,
      y: 100,
      width: 120,
      height: 20,
    });
  });

  it("keeps text that is shorter than the limit as it is", () => {
    const measured = { box: { x: 8, y: 100, width: 120, height: 20 }, lineCount: 1 };

    expect(truncateTextBox(measured, 3, content).lineCount).toBe(1);
  });
});
