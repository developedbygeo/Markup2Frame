import { describe, expect, it } from "vitest";
import { frame, rect, run, text } from "../../testing/tree-builders.ts";
import { overridesFor } from "./instance-overrides.ts";

const ASSET_A = `sha256:${"a".repeat(64)}`;
const ASSET_B = `sha256:${"b".repeat(64)}`;

function photo(assetId: string) {
  return rect({ fills: [{ type: "IMAGE", assetId, scaleMode: "FILL" }] });
}

describe("overridesFor", () => {
  it("needs no overrides for a copy of the source", () => {
    const source = frame({ children: [photo(ASSET_A), text({ characters: "Same" })] });
    const copy = frame({ children: [photo(ASSET_A), text({ characters: "Same" })] });

    expect(overridesFor(source, copy)).toEqual([]);
  });

  it("overrides text that says something else", () => {
    const source = frame({ children: [rect(), text({ characters: "Starter" })] });
    const title = text({ characters: "Pro" });

    expect(overridesFor(source, frame({ children: [rect(), title] }))).toEqual([
      { kind: "text", path: [1], node: title },
    ]);
  });

  it("overrides text that links somewhere else", () => {
    const link = (url: string) => text({ runs: [run({ link: url })] });
    const source = frame({ children: [link("https://example.com/a")] });

    expect(
      overridesFor(source, frame({ children: [link("https://example.com/b")] })),
    ).toMatchObject([{ kind: "text", path: [0] }]);
  });

  it("overrides the fills of a layer that shows another image", () => {
    const source = frame({ children: [photo(ASSET_A)] });
    const otherPhoto = photo(ASSET_B);

    expect(overridesFor(source, frame({ children: [otherPhoto] }))).toEqual([
      { kind: "fills", path: [0], node: otherPhoto },
    ]);
  });

  it("gives the path down to a nested layer", () => {
    const nested = (characters: string) =>
      frame({ children: [rect(), frame({ children: [rect(), text({ characters })] })] });

    expect(overridesFor(nested("One"), nested("Two"))).toMatchObject([
      { kind: "text", path: [1, 1] },
    ]);
  });

  it("overrides the background image of the instance itself", () => {
    const withBackground = (assetId: string) =>
      frame({ fills: [{ type: "IMAGE", assetId, scaleMode: "FILL" }], children: [text()] });

    expect(overridesFor(withBackground(ASSET_A), withBackground(ASSET_B))).toMatchObject([
      { kind: "fills", path: [] },
    ]);
  });
});
