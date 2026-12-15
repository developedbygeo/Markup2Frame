import type { Variable } from "@markup2frame/schema/types";
import { describe, expect, it } from "vitest";
import { createVariableLookup, NO_VARIABLES } from "./variable-lookup.ts";

const BLUE = { r: 37 / 255, g: 99 / 255, b: 235 / 255, a: 1 };
const VARIABLES: Variable[] = [
  { name: "--brand", type: "COLOR", value: BLUE },
  { name: "--accent", type: "COLOR", value: BLUE },
  { name: "--size-4", type: "NUMBER", value: 16 },
  { name: "--radius-lg", type: "NUMBER", value: 16 },
  { name: "--space-2", type: "NUMBER", value: 8 },
];
const lookup = createVariableLookup(
  VARIABLES,
  VARIABLES.map((variable) => `id:${variable.name}`),
);

describe("createVariableLookup", () => {
  it("finds the colour variable with the same value, the first one declared", () => {
    expect(lookup.colorVariableId(BLUE)).toBe("id:--brand");
  });

  it("tolerates rounding in a colour channel", () => {
    expect(lookup.colorVariableId({ ...BLUE, r: 0.1451 })).toBe("id:--brand");
  });

  it("finds no variable for a colour with another opacity", () => {
    expect(lookup.colorVariableId({ ...BLUE, a: 0.5 })).toBeNull();
  });

  it("prefers a number variable named for what it is used for", () => {
    expect(lookup.numberVariableId(16, "RADIUS")).toBe("id:--radius-lg");
  });

  it("does not use a variable named for another purpose", () => {
    expect(lookup.numberVariableId(16, "SPACING")).toBe("id:--size-4");
    expect(lookup.numberVariableId(8, "RADIUS")).toBeNull();
  });

  it("never binds zero", () => {
    const withZero = createVariableLookup([{ name: "--none", type: "NUMBER", value: 0 }], ["id"]);

    expect(withZero.numberVariableId(0, "SPACING")).toBeNull();
  });

  it("finds nothing when there are no variables", () => {
    expect(NO_VARIABLES.colorVariableId(BLUE)).toBeNull();
    expect(NO_VARIABLES.numberVariableId(16, "SPACING")).toBeNull();
  });
});
