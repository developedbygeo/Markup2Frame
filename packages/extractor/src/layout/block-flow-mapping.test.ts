import { describe, expect, it } from "vitest";
import { box, flexContainer } from "../testing/layout-builders.ts";
import { mapBlockFlow } from "./block-flow-mapping.ts";

const FRAME = { width: 400, height: 200 };
const SIDE_PADDING_20 = { top: 0, right: 20, bottom: 0, left: 20 };

function block(padding = SIDE_PADDING_20) {
  return flexContainer({ display: "block", padding });
}

describe("mapBlockFlow", () => {
  it("reads the gap and the padding from where the blocks sit", () => {
    const stack = [box(20, 30, 360, 40), box(20, 82, 360, 40), box(20, 134, 200, 40)];

    expect(mapBlockFlow(block(), FRAME, stack)).toEqual({
      mode: "VERTICAL",
      gap: 12,
      padding: [30, 20, 26, 20],
      primaryAlign: "MIN",
      counterAlign: "MIN",
    });
  });

  it("centres blocks that sit in the middle of the content box", () => {
    const stack = [box(100, 0, 200, 40), box(150, 40, 100, 40)];

    expect(mapBlockFlow(block(), FRAME, stack)).toMatchObject({
      counterAlign: "CENTER",
      padding: [0, 20, 120, 20],
    });
  });

  it("treats a shared indent as left padding", () => {
    const stack = [box(60, 0, 100, 40), box(60, 40, 180, 40)];

    expect(mapBlockFlow(block(), FRAME, stack)).toMatchObject({
      counterAlign: "MIN",
      padding: [0, 20, 120, 40 + 20],
    });
  });

  it("starts the padding after the border", () => {
    const style = flexContainer({
      display: "block",
      border: { top: 2, right: 2, bottom: 2, left: 2 },
    });

    expect(mapBlockFlow(style, FRAME, [box(2, 12, 396, 40)])).toMatchObject({
      padding: [10, 0, 146, 0],
    });
  });

  it("maps nothing when the spacing between blocks varies", () => {
    const stack = [box(20, 0, 360, 40), box(20, 50, 360, 40), box(20, 130, 360, 40)];

    expect(mapBlockFlow(block(), FRAME, stack)).toBeNull();
  });

  it("maps nothing when blocks overlap", () => {
    const stack = [box(20, 0, 360, 40), box(20, 30, 360, 40)];

    expect(mapBlockFlow(block(), FRAME, stack)).toBeNull();
  });

  it("maps nothing when the left edges differ and the blocks are not centred", () => {
    const stack = [box(20, 0, 100, 40), box(90, 40, 100, 40)];

    expect(mapBlockFlow(block(), FRAME, stack)).toBeNull();
  });

  it("maps nothing for a container that is not laid out as blocks", () => {
    const style = flexContainer({ display: "inline-block" });

    expect(mapBlockFlow(style, FRAME, [box(0, 0, 100, 40)])).toBeNull();
  });

  it("maps nothing for a container without children in flow", () => {
    expect(mapBlockFlow(block(), FRAME, [])).toBeNull();
  });
});
