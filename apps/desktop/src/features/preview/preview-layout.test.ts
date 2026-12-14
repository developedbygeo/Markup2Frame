import { describe, expect, it } from "vitest";
import { layOutPreviews } from "./preview-layout";

describe("layOutPreviews", () => {
  it("shrinks a single page so its whole width is visible", () => {
    const layout = layOutPreviews({ width: 720, height: 450 }, [1440]);

    expect(layout).toEqual({ scale: 0.5, pageHeight: 900, showsLabels: false });
  });

  it("never enlarges a page beyond its real size", () => {
    const layout = layOutPreviews({ width: 2000, height: 800 }, [1440]);

    expect(layout).toEqual({ scale: 1, pageHeight: 800, showsLabels: false });
  });

  it("fits several pages next to each other, with room for the gaps and the labels", () => {
    const layout = layOutPreviews({ width: 939, height: 474 }, [1440, 390]);

    expect(layout).toEqual({ scale: 0.5, pageHeight: 900, showsLabels: true });
  });

  it("stops shrinking when the pages would become unreadable, and scrolls instead", () => {
    const layout = layOutPreviews({ width: 400, height: 224 }, [1440, 1024, 390]);

    expect(layout).toEqual({ scale: 0.25, pageHeight: 800, showsLabels: true });
  });

  it("has no height before the container was measured", () => {
    expect(layOutPreviews({ width: 0, height: 0 }, [1440, 390])).toEqual({
      scale: 1,
      pageHeight: 0,
      showsLabels: true,
    });
  });
});
