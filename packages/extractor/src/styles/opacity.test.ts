import { describe, expect, it } from "vitest";
import { mapOpacity } from "./opacity.ts";

describe("mapOpacity", () => {
  it("returns the opacity of a translucent element", () => {
    expect(mapOpacity("0.4")).toBe(0.4);
  });

  it.each(["1", "", "auto"])("omits opacity for %j", (cssOpacity) => {
    expect(mapOpacity(cssOpacity)).toBeUndefined();
  });

  it("clamps negative values to zero", () => {
    expect(mapOpacity("-1")).toBe(0);
  });
});
