import type { ImagePaint, Paint } from "@markup2frame/schema/types";
import { isVisibleColor, parseColor } from "./color.ts";
import { splitOutsideParentheses } from "./css-values.ts";
import { parseConicGradient } from "./conic-gradient.ts";
import { parseLinearGradient } from "./gradient.ts";
import { parseRadialGradient } from "./radial-gradient.ts";
import type { BackgroundStyle, BoxSize, RegisterImage, StyleMapping } from "../types/index.ts";

interface BackgroundLayer {
  image: string;
  size: string;
  repeat: string;
}

export function mapBackground(
  style: BackgroundStyle,
  box: BoxSize,
  registerImage: RegisterImage,
): StyleMapping<Paint[]> {
  const mapping: StyleMapping<Paint[]> = { value: [], unsupported: [] };

  const color = parseColor(style.color);
  if (isVisibleColor(color)) {
    mapping.value.push({ type: "SOLID", color });
  }

  const layersFromBottomToTop = splitIntoLayers(style).reverse();
  for (const layer of layersFromBottomToTop) {
    const layerMapping = mapLayer(layer, box, registerImage);
    mapping.unsupported.push(...layerMapping.unsupported);
    if (layerMapping.value !== undefined) {
      mapping.value.push(layerMapping.value);
    }
  }
  return mapping;
}

function splitIntoLayers(style: BackgroundStyle): BackgroundLayer[] {
  if (style.image.trim() === "none" || style.image.trim() === "") {
    return [];
  }

  const images = splitOutsideParentheses(style.image, ",");
  const sizes = splitOutsideParentheses(style.size, ",");
  const repeats = splitOutsideParentheses(style.repeat, ",");

  return images
    .map((image, index) => ({
      image,
      size: valueForLayer(sizes, index, "auto"),
      repeat: valueForLayer(repeats, index, "repeat"),
    }))
    .filter((layer) => layer.image !== "none");
}

function valueForLayer(values: string[], layerIndex: number, fallback: string): string {
  if (values.length === 0) {
    return fallback;
  }
  return values[layerIndex % values.length] ?? fallback;
}

function mapLayer(
  layer: BackgroundLayer,
  box: BoxSize,
  registerImage: RegisterImage,
): StyleMapping<Paint | undefined> {
  const url = parseUrl(layer.image);
  if (url !== null) {
    return mapImageLayer(url, layer, registerImage);
  }

  const gradient =
    parseLinearGradient(layer.image, box) ??
    parseRadialGradient(layer.image, box) ??
    parseConicGradient(layer.image, box);
  if (gradient !== null) {
    return { value: gradient, unsupported: [] };
  }

  const [functionName = layer.image] = layer.image.split("(");
  return { value: undefined, unsupported: [`background-image: ${functionName}`] };
}

function mapImageLayer(
  url: string,
  layer: BackgroundLayer,
  registerImage: RegisterImage,
): StyleMapping<Paint> {
  const scaleMode = scaleModeFor(layer);
  const paint: ImagePaint = {
    type: "IMAGE",
    assetId: registerImage(url),
    scaleMode: scaleMode ?? "FILL",
  };
  const unsupported = scaleMode === null ? [`background-size: ${layer.size}`] : [];
  return { value: paint, unsupported };
}

function scaleModeFor(layer: BackgroundLayer): ImagePaint["scaleMode"] | null {
  if (layer.size === "cover") {
    return "FILL";
  }
  if (layer.size === "contain") {
    return "FIT";
  }
  const isTiled = layer.size === "auto" && layer.repeat !== "no-repeat";
  return isTiled ? "TILE" : null;
}

function parseUrl(cssImage: string): string | null {
  const match = /^url\((.*)\)$/s.exec(cssImage.trim());
  if (match?.[1] === undefined) {
    return null;
  }
  const withoutQuotes = match[1].trim().replace(/^(["'])(.*)\1$/s, "$2");
  return withoutQuotes.replace(/\\(.)/g, "$1");
}
