import type { AssetId } from "@markup2frame/schema/types";
import { describe, expect, it } from "vitest";
import type { BackgroundStyle } from "../types/index.ts";
import { mapBackground } from "./background.ts";

const BOX = { width: 100, height: 100 };
const WHITE = { r: 1, g: 1, b: 1, a: 1 };

function background(overrides: Partial<BackgroundStyle> = {}): BackgroundStyle {
  return { color: "rgba(0, 0, 0, 0)", image: "none", size: "auto", repeat: "repeat", ...overrides };
}

function useUrlAsAssetId(url: string): AssetId {
  return `asset-for:${url}`;
}

function map(overrides: Partial<BackgroundStyle>) {
  return mapBackground(background(overrides), BOX, useUrlAsAssetId);
}

describe("mapBackground", () => {
  it("returns no paints for a transparent background", () => {
    expect(map({})).toEqual({ value: [], unsupported: [] });
  });

  it("maps a solid color", () => {
    expect(map({ color: "rgb(255, 255, 255)" }).value).toEqual([{ type: "SOLID", color: WHITE }]);
  });

  it("maps an image that covers the box to a filling image paint", () => {
    const mapping = map({ image: 'url("https://example.test/photo.png")', size: "cover" });

    expect(mapping.value).toEqual([
      { type: "IMAGE", assetId: "asset-for:https://example.test/photo.png", scaleMode: "FILL" },
    ]);
  });

  it.each([
    ["contain", "no-repeat", "FIT"],
    ["auto", "repeat", "TILE"],
  ])("maps size %s with %s to scale mode %s", (size, repeat, scaleMode) => {
    const [paint] = map({ image: "url(a.png)", size, repeat }).value;

    expect(paint).toMatchObject({ scaleMode });
  });

  it("reports a size Figma cannot reproduce and fills instead", () => {
    const mapping = map({ image: "url(a.png)", size: "40px 20px", repeat: "no-repeat" });

    expect(mapping.value[0]).toMatchObject({ scaleMode: "FILL" });
    expect(mapping.unsupported).toEqual(["background-size: 40px 20px"]);
  });

  it("maps a linear gradient", () => {
    const mapping = map({ image: "linear-gradient(rgb(0, 0, 0), rgb(255, 255, 255))" });

    expect(mapping.value[0]?.type).toBe("GRADIENT_LINEAR");
  });

  it("orders paints bottom to top: color, then the last CSS layer, then the first", () => {
    const mapping = map({
      color: "rgb(255, 255, 255)",
      image: "url(top.png), linear-gradient(rgb(0, 0, 0), rgb(255, 255, 255))",
      size: "cover",
    });

    expect(mapping.value.map((paint) => paint.type)).toEqual(["SOLID", "GRADIENT_LINEAR", "IMAGE"]);
  });

  it("skips an empty layer between real ones", () => {
    const mapping = map({ image: "none, linear-gradient(rgb(0, 0, 0), rgb(255, 255, 255))" });

    expect(mapping.value.map((paint) => paint.type)).toEqual(["GRADIENT_LINEAR"]);
    expect(mapping.unsupported).toEqual([]);
  });

  it("reports an image function it cannot map", () => {
    const mapping = map({ image: "repeating-linear-gradient(rgb(0, 0, 0), rgb(255, 255, 255))" });

    expect(mapping).toEqual({
      value: [],
      unsupported: ["background-image: repeating-linear-gradient"],
    });
  });

  it("maps radial and conic gradients", () => {
    const mapping = map({
      image:
        "radial-gradient(rgb(0, 0, 0), rgb(255, 255, 255)), conic-gradient(rgb(0, 0, 0), rgb(255, 255, 255))",
    });

    expect(mapping.value.map((paint) => paint.type)).toEqual([
      "GRADIENT_ANGULAR",
      "GRADIENT_RADIAL",
    ]);
    expect(mapping.unsupported).toEqual([]);
  });
});
