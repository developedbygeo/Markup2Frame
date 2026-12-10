import type { Node as TreeNode } from "@markup2frame/schema/types";
import { hasArea } from "../geometry.ts";
import type { ExtractionContext, PageBox } from "../types/index.ts";
import { buildFrameNode, buildImageNode, buildSvgNode } from "./element-nodes.ts";
import { isIgnorableNode, isInlineContent } from "./inline-content.ts";
import { pageBoxOf } from "./page-box.ts";
import { buildTextNode } from "./text-node.ts";

const SKIPPED_TAGS = new Set(["SCRIPT", "STYLE", "HEAD", "TEMPLATE", "NOSCRIPT", "META", "LINK"]);

export function walkChildren(
  parent: Element,
  parentBox: PageBox,
  context: ExtractionContext,
): TreeNode[] {
  const nodes: TreeNode[] = [];
  let inlineRun: Node[] = [];

  const flushInlineRun = (): void => {
    const textNode = buildTextNode(inlineRun, parent, context);
    if (textNode !== null) {
      nodes.push(textNode);
    }
    inlineRun = [];
  };

  for (const child of parent.childNodes) {
    if (isIgnorableNode(child)) {
      continue;
    }
    if (isInlineContent(child)) {
      inlineRun.push(child);
      continue;
    }
    flushInlineRun();
    if (child instanceof Element) {
      nodes.push(...walkElement(child, parentBox, context));
    }
  }
  flushInlineRun();

  return nodes;
}

function walkElement(element: Element, parentBox: PageBox, context: ExtractionContext): TreeNode[] {
  if (SKIPPED_TAGS.has(element.tagName.toUpperCase())) {
    return [];
  }
  const style = getComputedStyle(element);
  if (style.display === "none") {
    return [];
  }
  if (style.display === "contents") {
    return walkChildren(element, parentBox, context);
  }

  const box = pageBoxOf(element);
  if (element instanceof SVGSVGElement) {
    return hasArea(box) ? [buildSvgNode(element, style, box, parentBox, context)] : [];
  }
  if (element instanceof HTMLImageElement) {
    return hasArea(box) ? [buildImageNode(element, style, box, parentBox, context)] : [];
  }

  const frame = buildFrameNode(element, style, box, parentBox, context);
  frame.children = walkChildren(element, box, context);

  const isInvisibleLeaf = !hasArea(box) && frame.children.length === 0;
  return isInvisibleLeaf ? [] : [frame];
}
