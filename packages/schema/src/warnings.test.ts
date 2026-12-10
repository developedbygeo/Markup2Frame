import { describe, expect, it } from "vitest";
import { isWarningCode } from "./warnings.ts";

describe("isWarningCode", () => {
  it("recognises a known code", () => {
    expect(isWarningCode("FONT_FALLBACK")).toBe(true);
  });

  it("rejects an unknown code", () => {
    expect(isWarningCode("SOMETHING_ELSE")).toBe(false);
  });

  it("rejects names inherited from Object.prototype", () => {
    expect(isWarningCode("toString")).toBe(false);
  });
});
