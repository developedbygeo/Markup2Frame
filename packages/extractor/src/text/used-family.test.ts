import { describe, expect, it } from "vitest";
import { isGenericFamily, pickUsedFamily } from "./used-family.ts";

function installed(...families: string[]): (family: string) => boolean {
  return (family) => families.includes(family);
}

describe("pickUsedFamily", () => {
  it("uses the first family when it is available", () => {
    expect(pickUsedFamily(["Arial", "sans-serif"], installed("Arial"))).toEqual({
      family: "Arial",
      fallbacks: ["sans-serif"],
    });
  });

  it("skips families the browser could not have used", () => {
    const families = ["Iowan Old Style", "Palatino Linotype", "Georgia", "serif"];

    expect(pickUsedFamily(families, installed("Palatino Linotype", "Georgia"))).toEqual({
      family: "Palatino Linotype",
      fallbacks: ["Georgia", "serif"],
    });
  });

  it("stops at a generic keyword, which the browser always resolves", () => {
    const families = ["Missing Sans", "ui-sans-serif", "Segoe UI", "sans-serif"];

    expect(pickUsedFamily(families, installed("Segoe UI"))).toEqual({
      family: "ui-sans-serif",
      fallbacks: ["Segoe UI", "sans-serif"],
    });
  });

  it("keeps the list as written when nothing in it is available", () => {
    expect(pickUsedFamily(["Missing Sans", "Also Missing"], installed())).toEqual({
      family: "Missing Sans",
      fallbacks: ["Also Missing"],
    });
  });

  it("falls back to sans-serif for an empty list", () => {
    expect(pickUsedFamily([], installed())).toEqual({ family: "sans-serif", fallbacks: [] });
  });
});

describe("isGenericFamily", () => {
  it.each(["sans-serif", "ui-sans-serif", "system-ui", "-apple-system", "BlinkMacSystemFont"])(
    "treats %s as a keyword, not a font",
    (family) => {
      expect(isGenericFamily(family)).toBe(true);
    },
  );

  it("treats a named font as a font", () => {
    expect(isGenericFamily("Segoe UI")).toBe(false);
  });
});
