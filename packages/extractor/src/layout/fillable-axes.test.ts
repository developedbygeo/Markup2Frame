import type { Node, TextNode } from "@markup2frame/schema/types";
import { describe, expect, it } from "vitest";
import { fillableAxesOf } from "./fillable-axes.ts";

const BOX = { id: "n1", name: "node", x: 0, y: 0, width: 10, height: 10 };
const FRAME: Node = { ...BOX, type: "FRAME", fills: [], children: [] };

function text(autoResize: TextNode["autoResize"]): Node {
  return { ...BOX, type: "TEXT", characters: "", align: "LEFT", runs: [], autoResize };
}

describe("fillableAxesOf", () => {
  it("lets a frame fill both axes", () => {
    expect(fillableAxesOf(FRAME)).toEqual({ horizontal: true, vertical: true });
  });

  it("keeps a rotated node at its own size", () => {
    expect(fillableAxesOf({ ...FRAME, rotation: 90 })).toEqual({
      horizontal: false,
      vertical: false,
    });
  });

  it("lets wrapping text fill the width only", () => {
    expect(fillableAxesOf(text("HEIGHT"))).toEqual({ horizontal: true, vertical: false });
  });

  it("keeps single-line text hugging on both axes", () => {
    expect(fillableAxesOf(text("WIDTH_AND_HEIGHT"))).toEqual({
      horizontal: false,
      vertical: false,
    });
  });
});
