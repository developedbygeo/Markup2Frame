import type { TextNode, TextRun } from "@markup2frame/schema/types";
import { parsePixels } from "../styles/css-values.ts";

const TEXT_ALIGN_BY_CSS_KEYWORD: Partial<Record<string, TextNode["align"]>> = {
  center: "CENTER",
  right: "RIGHT",
  end: "RIGHT",
  justify: "JUSTIFIED",
};

const TEXT_CASE_BY_CSS_KEYWORD: Partial<Record<string, TextRun["textCase"]>> = {
  uppercase: "UPPER",
  lowercase: "LOWER",
  capitalize: "TITLE",
};

export function parseLineHeight(cssLineHeight: string): TextRun["lineHeight"] {
  const pixels = parsePixels(cssLineHeight);
  return pixels === null ? { unit: "AUTO" } : { unit: "PIXELS", value: pixels };
}

export function parseLetterSpacing(cssLetterSpacing: string): TextRun["letterSpacing"] {
  return { unit: "PIXELS", value: parsePixels(cssLetterSpacing) ?? 0 };
}

export function mapTextAlign(cssTextAlign: string): TextNode["align"] {
  return TEXT_ALIGN_BY_CSS_KEYWORD[cssTextAlign] ?? "LEFT";
}

export function mapTextCase(cssTextTransform: string): TextRun["textCase"] {
  return TEXT_CASE_BY_CSS_KEYWORD[cssTextTransform];
}

export function mapDecoration(
  isUnderlined: boolean,
  isStruckThrough: boolean,
): TextRun["decoration"] {
  if (isUnderlined) {
    return "UNDERLINE";
  }
  return isStruckThrough ? "STRIKETHROUGH" : undefined;
}
