import { describe, expect, it } from "vitest";
import { figmaVariableName, toVariableSpec } from "./variable-spec.ts";

describe("figmaVariableName", () => {
  it("drops the leading dashes of a custom property", () => {
    expect(figmaVariableName("--color-brand")).toBe("color-brand");
  });

  it("replaces characters Figma does not accept in a name", () => {
    expect(figmaVariableName("--space.1{x}")).toBe("space-1-x-");
  });

  it("names a property that is nothing but dashes", () => {
    expect(figmaVariableName("--")).toBe("unnamed");
  });
});

describe("toVariableSpec", () => {
  it("keeps a colour as a colour", () => {
    const value = { r: 1, g: 0, b: 0, a: 1 };

    expect(toVariableSpec({ name: "--danger", type: "COLOR", value })).toEqual({
      name: "danger",
      type: "COLOR",
      value,
    });
  });

  it("makes a number a Figma float", () => {
    expect(toVariableSpec({ name: "--gap", type: "NUMBER", value: 24 })).toEqual({
      name: "gap",
      type: "FLOAT",
      value: 24,
    });
  });
});
