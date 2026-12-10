import { describe, expect, it } from "vitest";
import type { AutoLayoutInput } from "../types/index.ts";
import { planAutoLayout } from "./plan-auto-layout.ts";
import { box, flexContainer, layoutChild } from "../testing/layout-builders.ts";

const PADDING_10 = { top: 10, right: 10, bottom: 10, left: 10 };

function rowOfTwo(overrides: Partial<AutoLayoutInput> = {}): AutoLayoutInput {
  return {
    frameSize: { width: 100, height: 40 },
    style: flexContainer({ columnGap: 10, padding: PADDING_10 }),
    children: [
      layoutChild("first", box(10, 10, 35, 20)),
      layoutChild("second", box(55, 10, 35, 20)),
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
      { id: "first", isOutOfFlow: false, fillsPrimary: false, fillsCounter: true },
      { id: "second", isOutOfFlow: false, fillsPrimary: false, fillsCounter: true },
      { id: "badge", isOutOfFlow: true, fillsPrimary: false, fillsCounter: false },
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

    expect(plan?.placements.map((placement) => placement.fillsPrimary)).toEqual([false, true]);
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

    expect(plan?.placements.map((placement) => placement.fillsPrimary)).toEqual([false, false]);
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
      placements: [{ fillsCounter: false }, { fillsCounter: false }],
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
      placements: [{ fillsCounter: false }, { fillsCounter: false }],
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
    const input: AutoLayoutInput = {
      frameSize: { width: 100, height: 70 },
      style: flexContainer({ flexDirection: "column", rowGap: 10, padding: PADDING_10 }),
      children: [
        layoutChild("first", box(10, 10, 80, 20)),
        layoutChild("second", box(10, 40, 80, 20)),
      ],
    };

    expect(planAutoLayout(input)).toMatchObject({
      sizing: { h: "FIXED", v: "HUG" },
      placements: [{ fillsCounter: true }, { fillsCounter: true }],
    });
  });
});
