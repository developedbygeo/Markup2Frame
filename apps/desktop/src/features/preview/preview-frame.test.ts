import { describe, expect, it } from "vitest";
import { fitPreviewFrame } from "./preview-frame";

describe("fitPreviewFrame", () => {
  it("shrinks the page so the whole viewport width is visible", () => {
    const frame = fitPreviewFrame({ width: 720, height: 450 }, 1440);

    expect(frame).toEqual({ scale: 0.5, width: 1440, height: 900 });
  });

  it("never enlarges the page beyond its real size", () => {
    const frame = fitPreviewFrame({ width: 2000, height: 800 }, 1440);

    expect(frame).toEqual({ scale: 1, width: 1440, height: 800 });
  });

  it("has no height before the container was measured", () => {
    expect(fitPreviewFrame({ width: 0, height: 0 }, 1440)).toEqual({
      scale: 1,
      width: 1440,
      height: 0,
    });
  });
});
