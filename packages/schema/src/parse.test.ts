import { describe, expect, it } from "vitest";
import { parseTree } from "./parse.ts";
import {
  buttonNode,
  designTree,
  labelNode,
  rootFrame,
  solidPaint,
  textRun,
  treeWithButton,
} from "./testing/builders.ts";

function errorsOf(input: unknown): string[] {
  const result = parseTree(input);
  return result.ok ? [] : result.errors;
}

describe("parseTree", () => {
  it("returns the typed tree for the documented example", () => {
    const result = parseTree(designTree());

    expect(result).toMatchObject({ ok: true, tree: { version: "0.1.0" } });
  });

  it("keeps nested children", () => {
    const result = parseTree(designTree());

    expect(result).toMatchObject({
      tree: { roots: [{ children: [{ type: "FRAME", children: [{ type: "TEXT" }] }] }] },
    });
  });

  it("accepts a newer minor version", () => {
    expect(errorsOf(designTree({ version: "0.9.3" }))).toEqual([]);
  });

  it("rejects another major version with one clear message", () => {
    expect(errorsOf(designTree({ version: "1.0.0" }))).toEqual([
      "This Design Tree is version 1.0.0, but this build reads version 0.x. Update the app and the plugin to the same release.",
    ]);
  });

  it("drops unknown fields at every level", () => {
    const input = designTree({
      addedInLaterVersion: true,
      roots: [rootFrame({ addedInLaterVersion: true })],
    });

    const result = parseTree(input);

    expect(result.ok).toBe(true);
    expect(JSON.stringify(result)).not.toContain("addedInLaterVersion");
  });

  it("points at the failing field inside nested nodes", () => {
    const invalidPaint = solidPaint({ r: "red", g: 0, b: 0, a: 1 });
    const input = treeWithButton(buttonNode({ fills: [invalidPaint] }));

    const errors = errorsOf(input);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/^roots\[0\]\.children\[0\]\.fills\[0\]\.color\.r: /);
  });

  it("rejects an unknown node type", () => {
    const input = treeWithButton(buttonNode({ type: "ELLIPSE" }));

    expect(errorsOf(input)[0]).toMatch(/^roots\[0\]\.children\[0\]\.type: /);
  });

  it("rejects text runs that stop before the end of the text", () => {
    const shortRun = textRun({ end: 5 });
    const input = treeWithButton(buttonNode({ children: [labelNode({ runs: [shortRun] })] }));

    expect(errorsOf(input)).toEqual([
      "roots[0].children[0].children[0].runs: runs end at 5 but the text has 11 characters",
    ]);
  });

  it("rejects a viewport that was not rendered at scale 1", () => {
    const retinaViewport = { width: 1440, height: 900, dpr: 2 };
    const input = designTree({ roots: [rootFrame({ viewport: retinaViewport })] });

    expect(errorsOf(input)[0]).toMatch(/^roots\[0\]\.viewport\.dpr: /);
  });

  it("rejects an asset id that is not a sha256 digest", () => {
    const input = designTree({ assets: { abc: { mime: "image/png", width: 1, height: 1 } } });

    expect(errorsOf(input)[0]).toMatch(/^assets\.abc: /);
  });

  it.each([null, [], "text", 3])("rejects %j because it is not an object", (input) => {
    expect(errorsOf(input)).toEqual(["A Design Tree must be a JSON object."]);
  });

  it("reports at most 20 errors and counts the rest", () => {
    const invalidButton = buttonNode({ id: "" });
    const thirtyInvalidButtons = Array.from({ length: 30 }, () => invalidButton);
    const input = designTree({ roots: [rootFrame({ children: thirtyInvalidButtons })] });

    const errors = errorsOf(input);

    expect(errors).toHaveLength(21);
    expect(errors.at(-1)).toBe("…and 10 more.");
  });
});
