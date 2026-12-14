import { describe, expect, it } from "vitest";
import { withoutPixelUnits } from "./svg-markup.ts";

describe("withoutPixelUnits", () => {
  it("turns pixel lengths into plain SVG numbers", () => {
    expect(withoutPixelUnits("2px")).toBe("2");
    expect(withoutPixelUnits("6px, 6px")).toBe("6, 6");
    expect(withoutPixelUnits("1.5px")).toBe("1.5");
  });

  it("leaves colors, keywords and references alone", () => {
    for (const value of ["rgb(24, 24, 27)", "none", 'url("#gradient")', "round", "0.5"]) {
      expect(withoutPixelUnits(value)).toBe(value);
    }
  });
});
