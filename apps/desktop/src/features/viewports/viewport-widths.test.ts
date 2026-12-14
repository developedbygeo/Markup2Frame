import { describe, expect, it } from "vitest";
import {
  addViewportWidth,
  canAddViewportWidth,
  canRemoveViewportWidth,
  removeViewportWidth,
  viewportWidthsSchema,
} from "./viewport-widths";

describe("addViewportWidth", () => {
  it("adds the typed width after the existing ones", () => {
    expect(addViewportWidth([1440], " 390 ")).toEqual({ ok: true, widths: [1440, 390] });
  });

  it.each([
    ["", "Enter a width in pixels."],
    ["wide", "Enter a width in pixels."],
    ["319", "Use at least 320 px."],
    ["3841", "Use at most 3840 px."],
    ["390.5", "Use a whole number of pixels."],
    ["1440", "1440 px is already in the list."],
  ])("refuses %j", (typedWidth, message) => {
    expect(addViewportWidth([1440], typedWidth)).toEqual({ ok: false, message });
  });

  it("refuses a fifth width", () => {
    const fullList = [1440, 1024, 768, 390];

    expect(canAddViewportWidth(fullList)).toBe(false);
    expect(addViewportWidth(fullList, "320")).toEqual({
      ok: false,
      message: "Remove a width first; 4 is the most.",
    });
  });
});

describe("removeViewportWidth", () => {
  it("removes the width", () => {
    expect(removeViewportWidth([1440, 390], 1440)).toEqual([390]);
  });

  it("keeps the last width, because a page needs one to render at", () => {
    expect(canRemoveViewportWidth([390])).toBe(false);
    expect(removeViewportWidth([390], 390)).toEqual([390]);
  });
});

describe("viewportWidthsSchema", () => {
  it.each([[[1440, 390]], [[320]], [[1440, 1024, 768, 390]]])("accepts %j", (widths) => {
    expect(viewportWidthsSchema.safeParse(widths).success).toBe(true);
  });

  it.each([[[]], [[1440, 1440]], [[100]], [[1440, 1280, 1024, 768, 390]]])(
    "rejects %j",
    (widths) => {
      expect(viewportWidthsSchema.safeParse(widths).success).toBe(false);
    },
  );
});
