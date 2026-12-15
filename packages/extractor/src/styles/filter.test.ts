import { describe, expect, it } from "vitest";
import { mapBackdropFilter, mapFilter } from "./filter.ts";

describe("mapFilter", () => {
  it("maps nothing when there is no filter", () => {
    expect(mapFilter("none")).toEqual({ value: [], unsupported: [] });
  });

  it("doubles the CSS blur to get the Figma layer blur radius", () => {
    expect(mapFilter("blur(4px)").value).toEqual([{ type: "LAYER_BLUR", radius: 8 }]);
  });

  it("reports the filter functions it cannot map", () => {
    expect(mapFilter("blur(2px) brightness(1.2) drop-shadow(rgb(0, 0, 0) 0px 1px 2px)")).toEqual({
      value: [{ type: "LAYER_BLUR", radius: 4 }],
      unsupported: ["filter: brightness", "filter: drop-shadow"],
    });
  });

  it("keeps one blur, because Figma has one layer blur per layer", () => {
    expect(mapFilter("blur(2px) blur(6px)")).toEqual({
      value: [{ type: "LAYER_BLUR", radius: 4 }],
      unsupported: ["filter: blur"],
    });
  });

  it("leaves out a blur of zero", () => {
    expect(mapFilter("blur(0px)")).toEqual({ value: [], unsupported: [] });
  });
});

describe("mapBackdropFilter", () => {
  it("maps a blur to a background blur", () => {
    expect(mapBackdropFilter("blur(8px)").value).toEqual([{ type: "BACKGROUND_BLUR", radius: 16 }]);
  });

  it("names the property in what it cannot map", () => {
    expect(mapBackdropFilter("saturate(1.8)").unsupported).toEqual(["backdrop-filter: saturate"]);
  });
});
