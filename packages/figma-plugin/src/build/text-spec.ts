import type { TextNode, TextRun } from "@markup2frame/schema/types";
import type { BuildContext, TextRangeSpec, TextSpec } from "../types/index.ts";
import { supportedHyperlink } from "./hyperlink.ts";
import { toFigmaPaints } from "./paints.ts";
import { toLayerSpec } from "./shape-spec.ts";

const TEXT_CASE_BY_TREE_CASE: Record<NonNullable<TextRun["textCase"]>, TextCase> = {
  UPPER: "UPPER",
  LOWER: "LOWER",
  TITLE: "TITLE",
};

export function toTextSpec(node: TextNode, context: BuildContext): TextSpec {
  return {
    ...toLayerSpec(node),
    characters: node.characters,
    autoResize: node.autoResize,
    alignHorizontal: node.align,
    alignVertical: node.verticalAlign ?? "TOP",
    maxLines: node.maxLines ?? null,
    endsWithEllipsis: node.truncation === "ENDING",
    ranges: node.runs.map((run) => toRangeSpec(run, node.id, context)),
  };
}

function toRangeSpec(run: TextRun, nodeId: string, context: BuildContext): TextRangeSpec {
  return {
    start: run.start,
    end: run.end,
    fontName: context.resolveFont(run.font),
    fontSize: run.size,
    fills: toFigmaPaints(run.fills, nodeId, context),
    lineHeight: run.lineHeight,
    letterSpacing: run.letterSpacing,
    decoration: run.decoration ?? "NONE",
    textCase: run.textCase === undefined ? "ORIGINAL" : TEXT_CASE_BY_TREE_CASE[run.textCase],
    hyperlink: supportedHyperlink(run.link),
  };
}
