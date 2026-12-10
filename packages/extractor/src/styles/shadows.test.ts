import { describe, expect, it } from "vitest";
import { mapShadows } from "./shadows.ts";

describe("mapShadows", () => {
  it("returns no effects for none", () => {
    expect(mapShadows("none")).toEqual({ value: [], unsupported: [] });
  });

  it("maps a drop shadow with spread", () => {
    expect(mapShadows("rgba(0, 0, 0, 0.1) 0px 4px 12px 2px").value).toEqual([
      { type: "DROP_SHADOW", color: { r: 0, g: 0, b: 0, a: 0.1 }, x: 0, y: 4, blur: 12, spread: 2 },
    ]);
  });

  it("maps an inset shadow to an inner shadow", () => {
    const [effect] = mapShadows("rgb(0, 0, 0) 1px 2px 3px 0px inset").value;

    expect(effect?.type).toBe("INNER_SHADOW");
  });

  it("defaults blur and spread to zero", () => {
    const [effect] = mapShadows("rgb(0, 0, 0) 1px 2px").value;

    expect(effect).toMatchObject({ blur: 0, spread: 0 });
  });

  it("keeps several shadows in CSS order", () => {
    const effects = mapShadows("rgb(0, 0, 0) 0px 1px 2px 0px, rgba(0, 0, 0, 0.5) 0px 8px 16px 0px");

    expect(effects.value.map((effect) => effect.y)).toEqual([1, 8]);
  });

  it("reports a shadow it cannot read and keeps the others", () => {
    const mapping = mapShadows("oklch(0.5 0.1 200) 0px 1px, rgb(0, 0, 0) 0px 2px");

    expect(mapping.value).toHaveLength(1);
    expect(mapping.unsupported).toEqual(["box-shadow: oklch(0.5 0.1 200) 0px 1px"]);
  });
});
