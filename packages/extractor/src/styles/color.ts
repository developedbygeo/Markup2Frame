import type { RGBA } from "@markup2frame/schema/types";
import { clampToRatio, parsePercentage } from "./css-values.ts";

const TRANSPARENT: RGBA = { r: 0, g: 0, b: 0, a: 0 };
const COLOR_FUNCTION = /^(rgba?|color)\((.*)\)$/;
const ARGUMENT_SEPARATORS = /[\s,/]+/;
const MAX_BYTE = 255;

export function parseColor(cssColor: string): RGBA | null {
  const normalized = cssColor.trim().toLowerCase();
  if (normalized === "transparent") {
    return TRANSPARENT;
  }

  const match = COLOR_FUNCTION.exec(normalized);
  const functionName = match?.[1];
  const argumentText = match?.[2];
  if (functionName === undefined || argumentText === undefined) {
    return null;
  }

  const functionArguments = argumentText.trim().split(ARGUMENT_SEPARATORS);
  if (functionName === "color") {
    return parseSrgbColorFunction(functionArguments);
  }
  return toColor(functionArguments, parseByteChannel);
}

export function isVisibleColor(color: RGBA | null): color is RGBA {
  return color !== null && color.a > 0;
}

function parseSrgbColorFunction(functionArguments: string[]): RGBA | null {
  const [colorSpace, ...channels] = functionArguments;
  if (colorSpace !== "srgb") {
    return null;
  }
  return toColor(channels, parseRatioChannel);
}

function toColor(
  channels: string[],
  parseChannel: (channel: string) => number | null,
): RGBA | null {
  const [red, green, blue, alpha = "1", ...unexpected] = channels;
  if (red === undefined || green === undefined || blue === undefined || unexpected.length > 0) {
    return null;
  }

  const r = parseChannel(red);
  const g = parseChannel(green);
  const b = parseChannel(blue);
  const a = parseRatioChannel(alpha);
  if (r === null || g === null || b === null || a === null) {
    return null;
  }
  return { r, g, b, a };
}

function parseByteChannel(channel: string): number | null {
  const percentage = parsePercentage(channel);
  if (percentage !== null) {
    return clampToRatio(percentage);
  }
  return parseNumber(channel, MAX_BYTE);
}

function parseRatioChannel(channel: string): number | null {
  const percentage = parsePercentage(channel);
  if (percentage !== null) {
    return clampToRatio(percentage);
  }
  return parseNumber(channel, 1);
}

function parseNumber(channel: string, maximum: number): number | null {
  if (channel === "none") {
    return 0;
  }
  if (!/^-?\d*\.?\d+(e-?\d+)?$/.test(channel)) {
    return null;
  }
  return clampToRatio(Number(channel) / maximum);
}
