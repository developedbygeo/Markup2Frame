import type { Paint as TreePaint } from "@markup2frame/schema/types";
import { describe, expect, it } from "vitest";
import { buildContext } from "../testing/tree-builders.ts";
import { toFigmaEffects, toFigmaPaints } from "./paints.ts";

const ASSET_ID = "sha256:2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824";
const HALF_RED = { r: 1, g: 0, b: 0, a: 0.5 };

function convert(paint: TreePaint, context = buildContext()): Paint | undefined {
  return toFigmaPaints([paint], "n1", context)[0];
}

describe("toFigmaPaints", () => {
  it("moves the alpha of a solid color into the paint's opacity", () => {
    expect(convert({ type: "SOLID", color: HALF_RED })).toEqual({
      type: "SOLID",
      color: { r: 1, g: 0, b: 0 },
      opacity: 0.5,
    });
  });

  it("keeps a gradient's transform and gives each stop its position and color", () => {
    const transform: [[number, number, number], [number, number, number]] = [
      [1, 0, 0],
      [0, 1, 0],
    ];
    const gradient: TreePaint = {
      type: "GRADIENT_LINEAR",
      transform,
      stops: [
        { pos: 0, color: HALF_RED },
        { pos: 1, color: { r: 0, g: 0, b: 1, a: 1 } },
      ],
    };

    expect(convert(gradient)).toEqual({
      type: "GRADIENT_LINEAR",
      gradientTransform: transform,
      gradientStops: [
        { position: 0, color: HALF_RED },
        { position: 1, color: { r: 0, g: 0, b: 1, a: 1 } },
      ],
    });
  });

  it("points an image paint at the image Figma created for the asset", () => {
    const context = buildContext({ [ASSET_ID]: "figma-image-hash" });

    expect(convert({ type: "IMAGE", assetId: ASSET_ID, scaleMode: "FIT" }, context)).toEqual({
      type: "IMAGE",
      imageHash: "figma-image-hash",
      scaleMode: "FIT",
      opacity: 1,
    });
  });

  it("uses a gray fill and warns when the image bytes never arrived", () => {
    const context = buildContext();

    const paint = convert({ type: "IMAGE", assetId: ASSET_ID, scaleMode: "FILL" }, context);

    expect(paint?.type).toBe("SOLID");
    expect(context.warnings).toMatchObject([{ code: "ASSET_SKIPPED", nodeId: "n1" }]);
  });
});

describe("toFigmaPaints with other gradients", () => {
  it.each(["GRADIENT_RADIAL", "GRADIENT_ANGULAR"] as const)("keeps the type of a %s", (type) => {
    const transform: [[number, number, number], [number, number, number]] = [
      [1, 0, 0],
      [0, 1, 0],
    ];
    const stops = [
      { pos: 0, color: HALF_RED },
      { pos: 1, color: HALF_RED },
    ];

    const [paint] = toFigmaPaints([{ type, stops, transform }], "n1", buildContext());

    expect(paint).toMatchObject({ type, gradientTransform: transform });
  });
});

describe("toFigmaEffects", () => {
  it("converts a drop shadow", () => {
    const shadow = {
      type: "DROP_SHADOW" as const,
      color: HALF_RED,
      x: 0,
      y: 4,
      blur: 12,
      spread: 2,
    };

    expect(toFigmaEffects([shadow])).toEqual([
      {
        type: "DROP_SHADOW",
        color: HALF_RED,
        offset: { x: 0, y: 4 },
        radius: 12,
        spread: 2,
        visible: true,
        blendMode: "NORMAL",
      },
    ]);
  });

  it("converts layer and background blurs", () => {
    const blurs = [
      { type: "LAYER_BLUR" as const, radius: 8 },
      { type: "BACKGROUND_BLUR" as const, radius: 20 },
    ];

    expect(toFigmaEffects(blurs)).toEqual([
      { type: "LAYER_BLUR", blurType: "NORMAL", radius: 8, visible: true },
      { type: "BACKGROUND_BLUR", blurType: "NORMAL", radius: 20, visible: true },
    ]);
  });

  it("returns no effects for a node without any", () => {
    expect(toFigmaEffects(undefined)).toEqual([]);
  });
});
