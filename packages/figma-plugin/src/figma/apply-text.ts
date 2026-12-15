import type { TextRangeSpec, TextSpec } from "../types/index.ts";
import { applyLayer, resizeTo } from "./apply-layer.ts";

export function applyText(node: TextNode, spec: TextSpec): void {
  applyLayer(node, spec);
  applyCharacters(node, spec);

  node.textAlignHorizontal = spec.alignHorizontal;
  node.textAlignVertical = spec.alignVertical;
  applySize(node, spec);
  if (spec.endsWithEllipsis) {
    node.textTruncation = "ENDING";
    node.maxLines = spec.maxLines;
  }
}

export function applyCharacters(node: TextNode, spec: TextSpec): void {
  const [firstRange] = spec.ranges;
  if (firstRange === undefined) {
    return;
  }
  node.fontName = firstRange.fontName;
  node.characters = spec.characters;
  spec.ranges.forEach((range) => {
    applyRange(node, range);
  });
}

function applyRange(node: TextNode, range: TextRangeSpec): void {
  const { start, end } = range;

  node.setRangeFontName(start, end, range.fontName);
  node.setRangeFontSize(start, end, range.fontSize);
  node.setRangeFills(start, end, range.fills);
  node.setRangeLineHeight(start, end, range.lineHeight);
  node.setRangeLetterSpacing(start, end, range.letterSpacing);
  node.setRangeTextDecoration(start, end, range.decoration);
  node.setRangeTextCase(start, end, range.textCase);
  if (range.hyperlink !== null) {
    node.setRangeHyperlink(start, end, { type: "URL", value: range.hyperlink });
  }
}

function applySize(node: TextNode, spec: TextSpec): void {
  if (spec.autoResize === "WIDTH_AND_HEIGHT") {
    node.textAutoResize = "WIDTH_AND_HEIGHT";
    return;
  }

  const height = spec.autoResize === "HEIGHT" ? node.height : spec.height;
  resizeTo(node, spec.width, height);
  node.textAutoResize = spec.autoResize;
}
