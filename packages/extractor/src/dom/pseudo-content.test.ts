import { describe, expect, it } from "vitest";
import { parsePseudoContent } from "./pseudo-content.ts";

describe("parsePseudoContent", () => {
  it.each(["none", "normal", ""])("reports no pseudo-element for %j", (cssContent) => {
    expect(parsePseudoContent(cssContent)).toEqual({ kind: "none" });
  });

  it("reads an empty string as a box without text", () => {
    expect(parsePseudoContent('""')).toEqual({ kind: "text", text: "" });
  });

  it("reads a quoted string", () => {
    expect(parsePseudoContent('"→"')).toEqual({ kind: "text", text: "→" });
  });

  it("joins several strings", () => {
    expect(parsePseudoContent(`"(" 'new' ")"`)).toEqual({ kind: "text", text: "(new)" });
  });

  it("unescapes quotes and backslashes", () => {
    expect(parsePseudoContent(String.raw`"say \"hi\" \\ bye"`)).toEqual({
      kind: "text",
      text: String.raw`say "hi" \ bye`,
    });
  });

  it.each(["counter(item)", 'url("icon.png")', '"Chapter " counter(chapter)', "attr(data-label)"])(
    "reports %s as unsupported",
    (cssContent) => {
      expect(parsePseudoContent(cssContent)).toEqual({ kind: "unsupported" });
    },
  );
});
