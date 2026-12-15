import type { TextNode } from "@markup2frame/schema/types";
import { hasArea, insetBox, relativeTo } from "../geometry.ts";
import { addInsets } from "../layout/axes.ts";
import { parsePixels } from "../styles/css-values.ts";
import { layOutCharacters } from "../text/character-layout.ts";
import { measureTextBox } from "../text/lines.ts";
import { buildRuns } from "../text/runs.ts";
import { maxLinesOf, truncateTextBox } from "../text/truncation.ts";
import { mapTextAlign } from "../text/typography.ts";
import type { ExtractionContext, PageBox } from "../types/index.ts";
import { nameForText } from "./naming.ts";
import { pageBoxOf, toPageBox } from "./page-box.ts";
import { readBorderInsets, readPaddingInsets } from "./read-styles.ts";
import { readRunStyle } from "./run-style.ts";
import { collectTextSegments } from "./text-segments.ts";

export function buildTextNode(
  inlineNodes: Node[],
  container: Element,
  context: ExtractionContext,
): TextNode | null {
  const containerStyle = getComputedStyle(container);
  const segments = collectTextSegments(inlineNodes, container);
  const preservesWhitespace = containerStyle.whiteSpace.startsWith("pre");
  const layout = layOutCharacters(segments, preservesWhitespace);
  const runs = buildRuns(
    layout.spans,
    segments.map((segment) => readRunStyle(segment, context.isFontAvailable)),
  );
  if (layout.characters === "" || runs.length === 0) {
    return null;
  }

  const containerBox = pageBoxOf(container);
  const contentInsets = addInsets(
    readBorderInsets(containerStyle),
    readPaddingInsets(containerStyle),
  );
  const containerContentBox = insetBox(containerBox, contentInsets);
  const measuredTextBox = measureTextBox({
    lineRects: measureLineRects(inlineNodes),
    lineHeightInPixels: parsePixels(containerStyle.lineHeight),
    containerContentBox,
  });
  if (measuredTextBox === null) {
    return null;
  }
  const maxLines = maxLinesOf({
    textOverflow: containerStyle.textOverflow,
    whiteSpace: containerStyle.whiteSpace,
    overflowX: containerStyle.overflowX,
    lineClamp: containerStyle.webkitLineClamp,
  });
  const textBox =
    maxLines === null
      ? measuredTextBox
      : truncateTextBox(measuredTextBox, maxLines, containerContentBox);

  for (const run of runs) {
    context.recordFont(run.font);
  }
  return {
    id: context.nextNodeId(),
    type: "TEXT",
    name: nameForText(layout.characters),
    ...relativeTo(textBox.box, containerBox),
    characters: layout.characters,
    autoResize: textBox.lineCount > 1 || maxLines !== null ? "HEIGHT" : "WIDTH_AND_HEIGHT",
    align: mapTextAlign(containerStyle.textAlign),
    maxLines: maxLines ?? undefined,
    truncation: maxLines === null ? undefined : "ENDING",
    lineCount: textBox.lineCount,
    runs,
  };
}

function measureLineRects(inlineNodes: Node[]): PageBox[] {
  const firstNode = inlineNodes[0];
  const lastNode = inlineNodes.at(-1);
  if (firstNode === undefined || lastNode === undefined) {
    return [];
  }

  const range = document.createRange();
  range.setStartBefore(firstNode);
  range.setEndAfter(lastNode);
  return Array.from(range.getClientRects()).map(toPageBox).filter(hasArea);
}
