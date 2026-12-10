import { describe, expect, it } from "vitest";
import type { TextPiece } from "../types/index.ts";
import { layOutCharacters } from "./character-layout.ts";

const LINE_BREAK: TextPiece = { text: "\n", isLineBreak: true };

function text(content: string): TextPiece {
  return { text: content, isLineBreak: false };
}

describe("layOutCharacters", () => {
  it("collapses whitespace and trims both ends of the block", () => {
    const layout = layOutCharacters([text("\n      Hello   world\n    ")], false);

    expect(layout).toEqual({ characters: "Hello world", spans: [{ start: 0, end: 11 }] });
  });

  it("keeps a single space between pieces", () => {
    const layout = layOutCharacters(
      [text("plain text with "), text("a bold run"), text(", then")],
      false,
    );

    expect(layout.characters).toBe("plain text with a bold run, then");
    expect(layout.spans).toEqual([
      { start: 0, end: 16 },
      { start: 16, end: 26 },
      { start: 26, end: 32 },
    ]);
  });

  it("does not double a space that spans two pieces", () => {
    const layout = layOutCharacters([text("one "), text(" two")], false);

    expect(layout.characters).toBe("one two");
  });

  it("gives a whitespace-only piece between words one space", () => {
    const layout = layOutCharacters([text("one"), text("\n  "), text("two")], false);

    expect(layout.characters).toBe("one two");
  });

  it("removes spaces around a line break", () => {
    const layout = layOutCharacters([text("first "), LINE_BREAK, text(" second")], false);

    expect(layout.characters).toBe("first\nsecond");
    expect(layout.spans).toEqual([
      { start: 0, end: 5 },
      { start: 5, end: 6 },
      { start: 6, end: 12 },
    ]);
  });

  it("leaves an empty span for a piece that collapses away", () => {
    const layout = layOutCharacters([text("word"), text("   ")], false);

    expect(layout).toEqual({
      characters: "word",
      spans: [
        { start: 0, end: 4 },
        { start: 4, end: 4 },
      ],
    });
  });

  it("keeps non-breaking spaces", () => {
    const layout = layOutCharacters([text("a  b")], false);

    expect(layout.characters).toBe("a  b");
  });

  it("keeps whitespace as written when the block preserves it", () => {
    const layout = layOutCharacters([text("  two  spaces\n")], true);

    expect(layout.characters).toBe("  two  spaces\n");
  });
});
