import { describe, expect, it } from "vitest";
import { mapBlendMode } from "./blend-mode.ts";

describe("mapBlendMode", () => {
  it("omits the default blend mode", () => {
    expect(mapBlendMode("normal")).toEqual({ value: undefined, unsupported: [] });
  });

  it("maps a hyphenated keyword", () => {
    expect(mapBlendMode("color-dodge").value).toBe("COLOR_DODGE");
  });

  it("reports a keyword Figma does not have", () => {
    expect(mapBlendMode("plus-lighter")).toEqual({
      value: undefined,
      unsupported: ["mix-blend-mode: plus-lighter"],
    });
  });
});
