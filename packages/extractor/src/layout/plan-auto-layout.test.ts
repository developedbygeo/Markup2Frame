import { describe, expect, it } from "vitest";
import type { AutoLayoutInput, SpecifiedSizes } from "../types/index.ts";
import { planAutoLayout } from "./plan-auto-layout.ts";
import { box, flexContainer, layoutChild } from "../testing/layout-builders.ts";

const PADDING_10 = { top: 10, right: 10, bottom: 10, left: 10 };
const NOT_FILLING = {
  isOutOfFlow: false,
  fillsHorizontally: false,
  fillsVertically: false,
  grows: false,
};
const AUTO_SIZES: SpecifiedSizes = { width: "AUTO", height: "AUTO" };

function rowOfTwo(overrides: Partial<AutoLayoutInput> = {}): AutoLayoutInput {
  return {
    frameSize: { width: 100, height: 40 },
    ownSizes: AUTO_SIZES,
    stacksBlockFlow: false,
    style: flexContainer({ columnGap: 10, padding: PADDING_10 }),
    children: [
      layoutChild("first", box(10, 10, 35, 20)),
      layoutChild("second", box(55, 10, 35, 20)),
    ],
    ...overrides,
  };
}

function columnOfTwo(overrides: Partial<AutoLayoutInput> = {}): AutoLayoutInput {
  return {
    frameSize: { width: 100, height: 70 },
    ownSizes: AUTO_SIZES,
    stacksBlockFlow: false,
    style: flexContainer({ flexDirection: "column", rowGap: 10, padding: PADDING_10 }),
    children: [
      layoutChild("first", box(10, 10, 80, 20)),
      layoutChild("second", box(10, 40, 80, 20)),
    ],
    ...overrides,
  };
}

function stackOfTwo(overrides: Partial<AutoLayoutInput> = {}): AutoLayoutInput {
  return {
    frameSize: { width: 240, height: 144 },
    ownSizes: AUTO_SIZES,
    stacksBlockFlow: true,
    style: flexContainer({
      display: "block",
      padding: { top: 0, right: 20, bottom: 0, left: 20 },
    }),
    children: [
      layoutChild("heading", box(20, 24, 200, 40)),
      layoutChild("button", box(20, 80, 120, 40)),
    ],
    ...overrides,
  };
}

describe("planAutoLayout", () => {
  it("returns no plan for a block container", () => {
    const input = rowOfTwo({ style: flexContainer({ display: "block" }) });

    expect(planAutoLayout(input)).toBeNull();
  });

  it("plans a row whose children sit where auto layout would put them", () => {
    expect(planAutoLayout(rowOfTwo())).toMatchObject({
      layout: { mode: "HORIZONTAL", gap: 10, padding: [10, 10, 10, 10] },
      sizing: { h: "HUG", v: "FIXED" },
    });
  });

  it("accepts children that are up to 2 px away from the prediction", () => {
    const input = rowOfTwo({
      children: [
        layoutChild("first", box(10, 10, 35, 20)),
        layoutChild("second", box(57, 12, 33, 18)),
      ],
    });

    expect(planAutoLayout(input)).not.toBeNull();
  });

  it("drops auto layout when a child is more than 2 px away from the prediction", () => {
    const pushedByMargin = layoutChild("second", box(60, 10, 30, 20));
    const input = rowOfTwo({
      children: [layoutChild("first", box(10, 10, 35, 20)), pushedByMargin],
    });

    expect(planAutoLayout(input)).toBeNull();
  });

  it("takes the border into account", () => {
    const input = rowOfTwo({
      frameSize: { width: 102, height: 42 },
      style: flexContainer({
        columnGap: 10,
        padding: PADDING_10,
        border: { top: 1, right: 1, bottom: 1, left: 1 },
      }),
      children: [
        layoutChild("first", box(11, 11, 35, 20)),
        layoutChild("second", box(56, 11, 35, 20)),
      ],
    });

    expect(planAutoLayout(input)).not.toBeNull();
  });

  it("keeps out-of-flow children absolute and plans around them", () => {
    const badge = layoutChild("badge", box(80, -5, 20, 20), { isOutOfFlow: true });
    const input = rowOfTwo({ children: [...rowOfTwo().children, badge] });

    expect(planAutoLayout(input)?.placements).toEqual([
      { ...NOT_FILLING, id: "first", fillsVertically: true },
      { ...NOT_FILLING, id: "second", fillsVertically: true },
      { ...NOT_FILLING, id: "badge", isOutOfFlow: true },
    ]);
  });

  it("returns no plan when every child is out of flow", () => {
    const input = rowOfTwo({
      children: [layoutChild("badge", box(0, 0, 20, 20), { isOutOfFlow: true })],
    });

    expect(planAutoLayout(input)).toBeNull();
  });

  it("lets a single growing child fill the primary axis", () => {
    const input = rowOfTwo({
      children: [
        layoutChild("fixed", box(10, 10, 20, 20)),
        layoutChild("growing", box(40, 10, 50, 20), { flexGrow: 1 }),
      ],
    });

    const plan = planAutoLayout(input);

    expect(plan?.placements.map((placement) => placement.grows)).toEqual([false, true]);
    expect(plan?.sizing.h).toBe("FIXED");
  });

  it("keeps growing children fixed when they did not end up the same size", () => {
    const input = rowOfTwo({
      children: [
        layoutChild("small", box(10, 10, 25, 20), { flexGrow: 1 }),
        layoutChild("large", box(45, 10, 45, 20), { flexGrow: 1 }),
      ],
    });

    const plan = planAutoLayout(input);

    expect(plan?.placements.map((placement) => placement.grows)).toEqual([false, false]);
  });

  it("does not stretch a child that sets its own alignment", () => {
    const input = rowOfTwo({
      children: [
        layoutChild("first", box(10, 10, 35, 20), { alignSelf: "flex-start" }),
        layoutChild("second", box(55, 10, 35, 20), { alignSelf: "flex-start" }),
      ],
    });

    expect(planAutoLayout(input)).toMatchObject({
      sizing: { h: "HUG", v: "HUG" },
      placements: [{ fillsVertically: false }, { fillsVertically: false }],
    });
  });

  it("does not let a child fill an axis it cannot fill", () => {
    const singleLineText = { horizontal: false, vertical: false };
    const input = rowOfTwo({
      children: [
        layoutChild("first", box(10, 10, 35, 20), {}, singleLineText),
        layoutChild("second", box(55, 10, 35, 20), {}, singleLineText),
      ],
    });

    expect(planAutoLayout(input)).toMatchObject({
      sizing: { h: "HUG", v: "HUG" },
      placements: [{ fillsVertically: false }, { fillsVertically: false }],
    });
  });

  it("keeps a space-between row at its measured width", () => {
    const input = rowOfTwo({
      style: flexContainer({ justifyContent: "space-between", padding: PADDING_10 }),
      children: [
        layoutChild("first", box(10, 10, 20, 20)),
        layoutChild("second", box(70, 10, 20, 20)),
      ],
    });

    expect(planAutoLayout(input)?.sizing.h).toBe("FIXED");
  });

  it("reports sizing per screen axis for a column", () => {
    expect(planAutoLayout(columnOfTwo())).toMatchObject({
      sizing: { h: "FIXED", v: "HUG" },
      placements: [{ fillsHorizontally: true }, { fillsHorizontally: true }],
    });
  });

  it("keeps a frame with a declared size fixed even when its children fit exactly", () => {
    const input = rowOfTwo({ ownSizes: { width: "OTHER", height: "AUTO" } });

    expect(planAutoLayout(input)?.sizing.h).toBe("FIXED");
  });

  it("lets a child declared as wide as its column fill it without stretching", () => {
    const fullWidth = { specifiedSizes: { width: "FULL", height: "AUTO" } } as const;
    const input = columnOfTwo({
      style: flexContainer({
        flexDirection: "column",
        alignItems: "flex-start",
        rowGap: 10,
        padding: PADDING_10,
      }),
      children: [
        layoutChild("first", box(10, 10, 80, 20), fullWidth),
        layoutChild("second", box(10, 40, 30, 20)),
      ],
    });

    expect(planAutoLayout(input)?.placements).toMatchObject([
      { fillsHorizontally: true },
      { fillsHorizontally: false },
    ]);
  });

  it("lets the one child declared as wide as its row take the space that is left", () => {
    const fullWidth = { specifiedSizes: { width: "FULL", height: "AUTO" } } as const;
    const input = rowOfTwo({
      children: [
        layoutChild("field", box(10, 10, 50, 20), fullWidth),
        layoutChild("button", box(70, 10, 20, 20)),
      ],
    });

    expect(planAutoLayout(input)).toMatchObject({
      sizing: { h: "FIXED" },
      placements: [{ grows: true, fillsHorizontally: true }, { grows: false }],
    });
  });

  it("ignores stacked blocks unless smart layout is on", () => {
    expect(planAutoLayout(stackOfTwo({ stacksBlockFlow: false }))).toBeNull();
  });

  it("turns stacked blocks into a column when smart layout is on", () => {
    expect(planAutoLayout(stackOfTwo())).toMatchObject({
      layout: { mode: "VERTICAL", gap: 16, padding: [24, 20, 24, 20], counterAlign: "MIN" },
      sizing: { h: "FIXED", v: "HUG" },
      placements: [{ fillsHorizontally: true }, { fillsHorizontally: false }],
    });
  });

  it("leaves blocks that sit side by side alone", () => {
    const input = stackOfTwo({
      children: [
        layoutChild("left", box(20, 24, 100, 40)),
        layoutChild("right", box(130, 24, 100, 40)),
      ],
    });

    expect(planAutoLayout(input)).toBeNull();
  });
});
