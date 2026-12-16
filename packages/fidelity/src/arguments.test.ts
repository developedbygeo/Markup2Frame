import { describe, expect, it } from "vitest";
import { parseArguments } from "./arguments.ts";

const FRAME_LINK = "https://www.figma.com/design/AbC123xyz/Landing?node-id=12-345";

function problemOf(argv: string[]): string | null {
  const parsed = parseArguments(argv);
  return parsed.ok ? null : parsed.problem;
}

describe("parseArguments", () => {
  it("compares a fixture with a frame link at the default width", () => {
    expect(parseArguments(["card", "--figma", FRAME_LINK])).toEqual({
      ok: true,
      request: {
        page: "card",
        viewportWidth: 1440,
        figmaImage: { kind: "link", frame: { fileKey: "AbC123xyz", nodeId: "12:345" } },
        outputFolder: null,
      },
    });
  });

  it("compares with an exported PNG at a chosen width and output folder", () => {
    const parsed = parseArguments([
      "--width",
      "390",
      "pages/landing",
      "--figma-png",
      "exports/mobile.png",
      "--out",
      "results",
    ]);

    expect(parsed).toEqual({
      ok: true,
      request: {
        page: "pages/landing",
        viewportWidth: 390,
        figmaImage: { kind: "file", path: "exports/mobile.png" },
        outputFolder: "results",
      },
    });
  });

  it("asks for exactly one page", () => {
    const expected = "Name one fixture or one path to a page.";

    expect(problemOf(["--figma", FRAME_LINK])).toBe(expected);
    expect(problemOf(["card", "button", "--figma", FRAME_LINK])).toBe(expected);
  });

  it("asks for exactly one source of the Figma image", () => {
    const expected = "Give either --figma <link> or --figma-png <file>.";

    expect(problemOf(["card"])).toBe(expected);
    expect(problemOf(["card", "--figma", FRAME_LINK, "--figma-png", "frame.png"])).toBe(expected);
  });

  it("rejects a link that does not point to a frame", () => {
    expect(problemOf(["card", "--figma", "https://www.figma.com/design/AbC/Landing"])).toContain(
      "Copy link to selection",
    );
  });

  it.each(["0", "200", "5000", "wide", "390.5"])("rejects the width %s", (width) => {
    expect(problemOf(["card", "--figma-png", "frame.png", "--width", width])).toBe(
      "--width must be a whole number from 320 to 3840.",
    );
  });

  it("rejects an unknown option and an option without a value", () => {
    expect(problemOf(["card", "--scale", "2"])).toBe("Unknown option --scale.");
    expect(problemOf(["card", "--figma-png"])).toBe("--figma-png needs a value.");
    expect(problemOf(["card", "--figma-png", "--width", "390"])).toBe("--figma-png needs a value.");
  });
});
