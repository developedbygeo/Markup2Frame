import type { FrameNode, TextNode } from "@markup2frame/schema/types";
import { describe, expect, it } from "vitest";
import { collapseWrapper } from "./collapse-wrapper.ts";

const RED_FILL = { type: "SOLID" as const, color: { r: 1, g: 0, b: 0, a: 1 } };

function frame(overrides: Partial<FrameNode> = {}): FrameNode {
  return {
    id: "wrapper",
    type: "FRAME",
    name: "div",
    x: 40,
    y: 60,
    width: 200,
    height: 24,
    fills: [],
    children: [],
    ...overrides,
  };
}

function text(overrides: Partial<TextNode> = {}): TextNode {
  return {
    id: "text",
    type: "TEXT",
    name: "Heading",
    x: 0,
    y: 0,
    width: 200,
    height: 24,
    characters: "Heading",
    autoResize: "WIDTH_AND_HEIGHT",
    align: "LEFT",
    runs: [],
    ...overrides,
  };
}

describe("collapseWrapper", () => {
  it("replaces an unstyled wrapper with the child that covers it", () => {
    const inner = frame({ id: "inner", x: 0, y: 0, fills: [RED_FILL] });

    const collapsed = collapseWrapper(frame({ children: [inner] }));

    expect(collapsed).toMatchObject({ id: "inner", x: 40, y: 60, fills: [RED_FILL] });
  });

  it("hands the rotation of the wrapper to the child that replaces it", () => {
    const inner = frame({ id: "inner", x: 0, y: 0, fills: [RED_FILL], rotation: 10 });

    const collapsed = collapseWrapper(frame({ rotation: 35, children: [inner] }));

    expect(collapsed).toMatchObject({ id: "inner", rotation: 45 });
  });

  it("clears layout settings the child got from the wrapper", () => {
    const inner = text({ sizing: { h: "FILL", v: "HUG" }, layoutGrow: 1 });

    const collapsed = collapseWrapper(frame({ children: [inner] }));

    expect(collapsed.sizing).toBeUndefined();
    expect(collapsed.layoutGrow).toBeUndefined();
  });

  it.each([
    ["a fill", { fills: [RED_FILL] }],
    ["an opacity", { opacity: 0.5 }],
    ["clipping", { clipsContent: true }],
  ])("keeps a wrapper that has %s", (_description, overrides) => {
    const wrapper = frame({ ...overrides, children: [text()] });

    expect(collapseWrapper(wrapper)).toBe(wrapper);
  });

  it("keeps a wrapper with several children", () => {
    const wrapper = frame({ children: [text({ id: "first" }), text({ id: "second" })] });

    expect(collapseWrapper(wrapper)).toBe(wrapper);
  });

  it("keeps a wrapper whose child is smaller and is not text", () => {
    const wrapper = frame({ children: [frame({ id: "inner", x: 0, y: 0, width: 50 })] });

    expect(collapseWrapper(wrapper)).toBe(wrapper);
  });

  it("widens left-aligned text to the block it sits in", () => {
    const collapsed = collapseWrapper(frame({ children: [text({ width: 80 })] }));

    expect(collapsed).toMatchObject({ id: "text", x: 40, y: 60, width: 200, autoResize: "HEIGHT" });
  });

  it("widens centered text that sits in the middle of the block", () => {
    const centered = text({ align: "CENTER", x: 60, width: 80 });

    expect(collapseWrapper(frame({ children: [centered] }))).toMatchObject({
      id: "text",
      width: 200,
    });
  });

  it("keeps the wrapper when the text is offset by something other than its alignment", () => {
    const wrapper = frame({ children: [text({ x: 16, width: 80 })] });

    expect(collapseWrapper(wrapper)).toBe(wrapper);
  });

  it("keeps the wrapper when the text does not span its height", () => {
    const wrapper = frame({ height: 48, children: [text({ width: 80 })] });

    expect(collapseWrapper(wrapper)).toBe(wrapper);
  });
});
