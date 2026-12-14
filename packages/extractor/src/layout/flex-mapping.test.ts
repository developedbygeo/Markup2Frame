import { describe, expect, it } from "vitest";
import { mapFlexContainer, stretchesAcrossContainer } from "./flex-mapping.ts";
import { flexContainer } from "../testing/layout-builders.ts";

describe("mapFlexContainer", () => {
  it("ignores an element that is not a flex container", () => {
    expect(mapFlexContainer(flexContainer({ display: "block" }))).toBeNull();
  });

  it("maps a row with gap, padding and alignment", () => {
    const style = flexContainer({
      display: "inline-flex",
      justifyContent: "center",
      alignItems: "center",
      columnGap: 8,
      rowGap: 4,
      padding: { top: 12, right: 20, bottom: 12, left: 20 },
    });

    expect(mapFlexContainer(style)).toEqual({
      mode: "HORIZONTAL",
      gap: 8,
      padding: [12, 20, 12, 20],
      primaryAlign: "CENTER",
      counterAlign: "CENTER",
    });
  });

  it("uses the row gap between the children of a column", () => {
    const style = flexContainer({ flexDirection: "column", rowGap: 16, columnGap: 4 });

    expect(mapFlexContainer(style)).toMatchObject({ mode: "VERTICAL", gap: 16 });
  });

  it("maps a wrapping row with a gap between its lines", () => {
    const style = flexContainer({ flexWrap: "wrap", columnGap: 8, rowGap: 12 });

    expect(mapFlexContainer(style)).toMatchObject({ wrap: true, gap: 8, counterGap: 12 });
  });

  it("maps space-between", () => {
    const style = flexContainer({ justifyContent: "space-between" });

    expect(mapFlexContainer(style)?.primaryAlign).toBe("SPACE_BETWEEN");
  });

  it.each([
    { flexDirection: "row-reverse" },
    { flexDirection: "column", flexWrap: "wrap" },
    { flexWrap: "wrap-reverse" },
    { justifyContent: "space-around" },
    { flexDirection: "column", alignItems: "baseline" },
  ])("leaves %j to absolute positioning", (overrides) => {
    expect(mapFlexContainer(flexContainer(overrides))).toBeNull();
  });

  it("understands the names newer Chromium gives flex-start and flex-end", () => {
    const style = flexContainer({ justifyContent: "flow-end", alignItems: "flow-start" });

    expect(mapFlexContainer(style)).toMatchObject({ primaryAlign: "MAX", counterAlign: "MIN" });
  });
});

describe("stretchesAcrossContainer", () => {
  it("follows the container when the child has no alignment of its own", () => {
    expect(stretchesAcrossContainer("auto", "normal")).toBe(true);
  });

  it("lets the child override the container", () => {
    expect(stretchesAcrossContainer("center", "stretch")).toBe(false);
  });
});
