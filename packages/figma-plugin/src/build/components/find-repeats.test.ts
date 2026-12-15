import type { FrameNode, Node } from "@markup2frame/schema/types";
import { describe, expect, it } from "vitest";
import { frame, rect, text, treeWith } from "../../testing/tree-builders.ts";
import { findRepeatedFrames } from "./find-repeats.ts";

function card(id: string, title = "Title", width = 200): FrameNode {
  return frame({ id, width, children: [rect({ id: `${id}-image` }), text({ characters: title })] });
}

function chosenIds(children: Node[]): string[] {
  return [...findRepeatedFrames(treeWith(children)).groupKeyByNodeId.keys()];
}

describe("findRepeatedFrames", () => {
  it("picks frames that look the same three times or more", () => {
    expect(chosenIds([card("a", "One"), card("b", "Two"), card("c", "Three")])).toEqual([
      "a",
      "b",
      "c",
    ]);
  });

  it("gives every member of a group the same key", () => {
    const plan = findRepeatedFrames(treeWith([card("a"), card("b"), card("c")]));

    expect(new Set(plan.groupKeyByNodeId.values()).size).toBe(1);
  });

  it("leaves two of a kind alone", () => {
    expect(chosenIds([card("a"), card("b")])).toEqual([]);
  });

  it("leaves a frame with a single layer inside alone", () => {
    const button = (id: string) => frame({ id, children: [text()] });

    expect(chosenIds([button("a"), button("b"), button("c")])).toEqual([]);
  });

  it("finds repeats that sit inside other frames", () => {
    const row = frame({ id: "row", children: [card("a"), card("b"), card("c")] });

    expect(chosenIds([row])).toEqual(["a", "b", "c"]);
  });

  it("picks the outermost of nested repeats", () => {
    const section = (id: string) =>
      frame({
        id,
        width: 600,
        children: [card(`${id}-1`), card(`${id}-2`), card(`${id}-3`)],
      });

    expect(chosenIds([section("x"), section("y"), section("z")])).toEqual(["x", "y", "z"]);
  });

  it("keeps different groups apart", () => {
    const wide = (id: string) => card(id, "Wide", 320);
    const plan = findRepeatedFrames(
      treeWith([card("a"), card("b"), card("c"), wide("d"), wide("e"), wide("f")]),
    );

    expect(new Set(plan.groupKeyByNodeId.values()).size).toBe(2);
    expect(plan.groupKeyByNodeId.get("a")).not.toBe(plan.groupKeyByNodeId.get("d"));
  });
});
