import { describe, expect, it } from "vitest";
import { classifySpecifiedSize, isLeftToLayout } from "./specified-size.ts";

describe("classifySpecifiedSize", () => {
  it.each(["auto", "fit-content", "max-content", "min-content", "fit-content(200px)"])(
    "treats %s as sized by content",
    (cssSize) => {
      expect(classifySpecifiedSize(cssSize)).toBe("AUTO");
    },
  );

  it("recognises a size that takes all the available space", () => {
    expect(classifySpecifiedSize("100%")).toBe("FULL");
  });

  it.each(["240px", "50%", "calc(100% - 20px)"])("treats %s as any other size", (cssSize) => {
    expect(classifySpecifiedSize(cssSize)).toBe("OTHER");
  });

  it("does not guess when the browser cannot tell the declared size", () => {
    expect(classifySpecifiedSize(null)).toBe("UNKNOWN");
  });
});

describe("isLeftToLayout", () => {
  it("is true unless the size was declared", () => {
    expect(isLeftToLayout("AUTO")).toBe(true);
    expect(isLeftToLayout("UNKNOWN")).toBe(true);
    expect(isLeftToLayout("OTHER")).toBe(false);
    expect(isLeftToLayout("FULL")).toBe(false);
  });
});
