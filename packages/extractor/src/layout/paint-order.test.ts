import { describe, expect, it } from "vitest";
import { paintLayerOf, sortByPaintOrder } from "./paint-order.ts";

describe("paintLayerOf", () => {
  it("ignores z-index on an element that is not positioned", () => {
    expect(paintLayerOf("static", "5")).toBe(paintLayerOf("static", "auto"));
  });

  it("keeps a relatively positioned element in page order, so auto layout order survives", () => {
    expect(paintLayerOf("relative", "auto")).toBe(paintLayerOf("static", "auto"));
    expect(paintLayerOf("sticky", "0")).toBe(paintLayerOf("static", "auto"));
  });

  it("paints an absolutely positioned element above the content in the flow", () => {
    expect(paintLayerOf("absolute", "auto")).toBeGreaterThan(paintLayerOf("static", "auto"));
    expect(paintLayerOf("fixed", "0")).toBe(paintLayerOf("absolute", "auto"));
  });

  it("paints content with a z-index above an absolute decoration without one", () => {
    expect(paintLayerOf("relative", "2")).toBeGreaterThan(paintLayerOf("absolute", "auto"));
  });

  it("paints a higher z-index above a lower one", () => {
    expect(paintLayerOf("relative", "2")).toBeGreaterThan(paintLayerOf("absolute", "1"));
  });

  it("paints a negative z-index below content in the flow", () => {
    expect(paintLayerOf("absolute", "-1")).toBeLessThan(paintLayerOf("static", "auto"));
  });
});

describe("sortByPaintOrder", () => {
  const layers: Record<string, number> = { blob: 1, content: 3, backdrop: -1, text: 0, note: 0 };
  const layerOf = (name: string): number => layers[name] ?? 0;

  it("moves content with a z-index above a decoration that comes later in the page", () => {
    expect(sortByPaintOrder(["content", "blob"], layerOf)).toEqual(["blob", "content"]);
  });

  it("moves a negative z-index to the back", () => {
    expect(sortByPaintOrder(["text", "backdrop"], layerOf)).toEqual(["backdrop", "text"]);
  });

  it("keeps page order among items on the same layer", () => {
    expect(sortByPaintOrder(["text", "blob", "note"], layerOf)).toEqual(["text", "note", "blob"]);
  });

  it("does not change the list it was given", () => {
    const items = ["content", "blob"];

    sortByPaintOrder(items, layerOf);

    expect(items).toEqual(["content", "blob"]);
  });
});
