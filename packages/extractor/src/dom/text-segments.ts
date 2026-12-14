import type { InheritedTextState, TextSegment } from "../types/index.ts";
import { externalLink } from "../text/link.ts";
import { isPainted } from "./read-styles.ts";

export function collectTextSegments(inlineNodes: Node[], container: Element): TextSegment[] {
  const segments: TextSegment[] = [];
  const containerState = inheritFrom(container, {
    isUnderlined: false,
    isStruckThrough: false,
    link: externalLink(container.closest("a[href]")?.getAttribute("href")),
  });

  for (const inlineNode of inlineNodes) {
    collectFromNode(inlineNode, container, containerState, segments);
  }
  return segments;
}

function collectFromNode(
  node: Node,
  parentElement: Element,
  inherited: InheritedTextState,
  segments: TextSegment[],
): void {
  if (node instanceof Text) {
    if (isPainted(getComputedStyle(parentElement))) {
      segments.push({
        text: node.data,
        isLineBreak: false,
        styleSource: parentElement,
        ...inherited,
      });
    }
    return;
  }
  if (!(node instanceof Element) || getComputedStyle(node).display === "none") {
    return;
  }
  if (node.tagName === "BR") {
    segments.push({ text: "\n", isLineBreak: true, styleSource: parentElement, ...inherited });
    return;
  }

  const state = inheritFrom(node, inherited);
  for (const child of node.childNodes) {
    collectFromNode(child, node, state, segments);
  }
}

function inheritFrom(element: Element, inherited: InheritedTextState): InheritedTextState {
  const decorationLine = getComputedStyle(element).textDecorationLine;
  const ownLink = element.tagName === "A" ? externalLink(element.getAttribute("href")) : undefined;

  return {
    isUnderlined: inherited.isUnderlined || decorationLine.includes("underline"),
    isStruckThrough: inherited.isStruckThrough || decorationLine.includes("line-through"),
    link: ownLink ?? inherited.link,
  };
}
