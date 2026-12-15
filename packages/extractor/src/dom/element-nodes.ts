import type { FrameNode, ImagePaint, RectNode, SvgNode } from "@markup2frame/schema/types";
import { relativeTo } from "../geometry.ts";
import type { ExtractionContext, PageBox } from "../types/index.ts";
import { readBoxVisuals } from "./box-visuals.ts";
import { identifyElement } from "./identity.ts";
import { serializeSvgWithComputedStyles } from "./svg-markup.ts";

const SCALE_MODE_BY_OBJECT_FIT: Partial<Record<string, ImagePaint["scaleMode"]>> = {
  fill: "FILL",
  cover: "FILL",
  contain: "FIT",
};

export function buildFrameNode(
  element: Element,
  style: CSSStyleDeclaration,
  box: PageBox,
  parentBox: PageBox,
  context: ExtractionContext,
): FrameNode {
  const identity = identifyElement(element, context);
  const clipsContent = style.overflowX !== "visible" || style.overflowY !== "visible";

  return {
    ...identity,
    type: "FRAME",
    ...relativeTo(box, parentBox),
    rotation: context.rotations.get(element),
    ...readBoxVisuals(style, box, identity.id, context),
    clipsContent: clipsContent ? true : undefined,
    children: [],
  };
}

export function buildImageNode(
  image: HTMLImageElement,
  style: CSSStyleDeclaration,
  box: PageBox,
  parentBox: PageBox,
  context: ExtractionContext,
): RectNode {
  const identity = identifyElement(image, context);
  const visuals = readBoxVisuals(style, box, identity.id, context);
  const sourceUrl = image.currentSrc || image.src;

  if (sourceUrl !== "") {
    const scaleMode = SCALE_MODE_BY_OBJECT_FIT[style.objectFit];
    if (scaleMode === undefined) {
      context.warnUnsupported(identity.id, [`object-fit: ${style.objectFit}`]);
    }
    visuals.fills.push({
      type: "IMAGE",
      assetId: context.registerImage(sourceUrl),
      scaleMode: scaleMode ?? "FIT",
    });
  }

  return {
    ...identity,
    type: "RECT",
    ...relativeTo(box, parentBox),
    rotation: context.rotations.get(image),
    ...visuals,
  };
}

export function buildSvgNode(
  svg: SVGSVGElement,
  style: CSSStyleDeclaration,
  box: PageBox,
  parentBox: PageBox,
  context: ExtractionContext,
): SvgNode {
  return {
    ...identifyElement(svg, context),
    type: "SVG",
    ...relativeTo(box, parentBox),
    rotation: context.rotations.get(svg),
    markup: serializeSvgWithComputedStyles(svg).replace(/currentColor/gi, style.color),
  };
}
