import { describe, expect, it } from "vitest";
import { buildContext, font, run, text, WHITE } from "../testing/tree-builders.ts";
import { toTextSpec } from "./text-spec.ts";

describe("toTextSpec", () => {
  it("carries over the text, its alignment and how it resizes", () => {
    const node = text({ characters: "Card heading", autoResize: "HEIGHT", align: "CENTER" });

    expect(toTextSpec(node, buildContext())).toMatchObject({
      characters: "Card heading",
      autoResize: "HEIGHT",
      alignHorizontal: "CENTER",
    });
  });

  it("starts text at the top and leaves it uncut unless the node says otherwise", () => {
    expect(toTextSpec(text(), buildContext())).toMatchObject({
      alignVertical: "TOP",
      maxLines: null,
      endsWithEllipsis: false,
    });
  });

  it("carries over truncation and vertical alignment", () => {
    const node = text({ verticalAlign: "CENTER", maxLines: 2, truncation: "ENDING" });

    expect(toTextSpec(node, buildContext())).toMatchObject({
      alignVertical: "CENTER",
      maxLines: 2,
      endsWithEllipsis: true,
    });
  });

  it("gives every run its range and style", () => {
    const node = text({
      runs: [run({ start: 0, end: 3, font: font({ style: "Bold", weight: 700 }), size: 20 })],
    });

    expect(toTextSpec(node, buildContext()).ranges).toEqual([
      {
        start: 0,
        end: 3,
        fontName: { family: "Inter", style: "Bold" },
        fontSize: 20,
        fills: [{ type: "SOLID", color: { r: 1, g: 1, b: 1 }, opacity: 1 }],
        lineHeight: { unit: "PIXELS", value: 24 },
        letterSpacing: { unit: "PIXELS", value: 0 },
        decoration: "NONE",
        textCase: "ORIGINAL",
        hyperlink: null,
      },
    ]);
  });

  it("uses the font the build resolved, which may be a replacement", () => {
    const context = buildContext();
    context.resolveFont = () => ({ family: "Inter", style: "Medium" });

    const [range] = toTextSpec(text(), context).ranges;

    expect(range?.fontName).toEqual({ family: "Inter", style: "Medium" });
  });

  it("maps decoration, case, automatic line height and links", () => {
    const node = text({
      runs: [
        run({
          decoration: "UNDERLINE",
          textCase: "UPPER",
          lineHeight: { unit: "AUTO" },
          link: "https://example.com",
          fills: [{ type: "SOLID", color: WHITE }],
        }),
      ],
    });

    expect(toTextSpec(node, buildContext()).ranges[0]).toMatchObject({
      decoration: "UNDERLINE",
      textCase: "UPPER",
      lineHeight: { unit: "AUTO" },
      hyperlink: "https://example.com",
    });
  });
});
