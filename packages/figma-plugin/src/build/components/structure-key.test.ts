import { describe, expect, it } from "vitest";
import { frame, rect, run, svg, text } from "../../testing/tree-builders.ts";
import { structureKeyOf } from "./structure-key.ts";

const ASSET_A = `sha256:${"a".repeat(64)}`;
const ASSET_B = `sha256:${"b".repeat(64)}`;
const VERTICAL = {
  mode: "VERTICAL" as const,
  gap: 8,
  padding: [16, 16, 16, 16] as [number, number, number, number],
  primaryAlign: "MIN" as const,
  counterAlign: "MIN" as const,
};

function card(title: string, overrides = {}) {
  return frame({
    name: "card",
    width: 200,
    height: 120,
    layout: VERTICAL,
    children: [rect({ height: 60 }), text({ characters: title, width: title.length * 8 })],
    ...overrides,
  });
}

describe("structureKeyOf", () => {
  it("is the same for frames that differ only in where they are and what their text says", () => {
    const first = card("Starter", { x: 0, y: 0 });
    const second = card("Professional plan", { x: 240, y: 0, name: "card two" });

    expect(structureKeyOf(first)).toBe(structureKeyOf(second));
  });

  it("is the same for frames that show different images in the same way", () => {
    const withImage = (assetId: string) =>
      card("Photo", {
        children: [rect({ fills: [{ type: "IMAGE", assetId, scaleMode: "FILL" }] })],
      });

    expect(structureKeyOf(withImage(ASSET_A))).toBe(structureKeyOf(withImage(ASSET_B)));
  });

  it("is the same for frames that sit in different cells of a grid", () => {
    const inCell = (column: number) => card("Starter", { gridCell: { row: 0, column } });

    expect(structureKeyOf(inCell(0))).toBe(structureKeyOf(inCell(2)));
  });

  it("differs when a style differs", () => {
    const rounded = card("Starter", { radius: [8, 8, 8, 8] });

    expect(structureKeyOf(rounded)).not.toBe(structureKeyOf(card("Starter")));
  });

  it("differs when the text is styled differently", () => {
    const bold = card("Starter", {
      children: [rect({ height: 60 }), text({ runs: [run({ size: 24 })] })],
    });

    expect(structureKeyOf(bold)).not.toBe(structureKeyOf(card("Starter")));
  });

  it("differs when the size differs on an axis that does not hug or fill", () => {
    expect(structureKeyOf(card("Starter", { width: 260 }))).not.toBe(
      structureKeyOf(card("Starter")),
    );
  });

  it("ignores the size on an axis that hugs its content", () => {
    const hugging = (height: number) =>
      card("Starter", { height, sizing: { h: "FIXED", v: "HUG" } });

    expect(structureKeyOf(hugging(120))).toBe(structureKeyOf(hugging(148)));
  });

  it("differs when a child placed by coordinates sits somewhere else", () => {
    const placed = (x: number) => frame({ children: [rect({ x }), rect({ x: 50 })] });

    expect(structureKeyOf(placed(0))).not.toBe(structureKeyOf(placed(10)));
  });

  it("differs when the drawings differ", () => {
    const withIcon = (markup: string) => frame({ children: [svg({ markup }), text()] });

    expect(structureKeyOf(withIcon("<svg><circle /></svg>"))).not.toBe(
      structureKeyOf(withIcon("<svg><rect /></svg>")),
    );
  });
});
