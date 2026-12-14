import type { FrameNode, Node as TreeNode } from "@markup2frame/schema/types";
import { hasArea } from "../geometry.ts";
import { applyAutoLayout } from "../layout/apply-auto-layout.ts";
import { fillableAxesOf } from "../layout/fillable-axes.ts";
import { sortByPaintOrder } from "../layout/paint-order.ts";
import { planAutoLayout } from "../layout/plan-auto-layout.ts";
import { collapseWrapper } from "../simplify/collapse-wrapper.ts";
import type { ExtractionContext, FlexItemHint, PageBox } from "../types/index.ts";
import { buildFrameNode, buildImageNode, buildSvgNode } from "./element-nodes.ts";
import { readFlexContainerStyle, readFlexItemHint } from "./flex-styles.ts";
import { isIgnorableNode, isInlineContent } from "./inline-content.ts";
import { pageBoxOf } from "./page-box.ts";
import { buildTextNode } from "./text-node.ts";

const IN_FLOW_HINT: FlexItemHint = {
  isOutOfFlow: false,
  flexGrow: 0,
  alignSelf: "auto",
  paintLayer: 0,
};
const SKIPPED_TAGS = new Set(["SCRIPT", "STYLE", "HEAD", "TEMPLATE", "NOSCRIPT", "META", "LINK"]);

function walkChildren(parent: Element, parentBox: PageBox, context: ExtractionContext): TreeNode[] {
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

export function walkChildrenInPaintOrder(
  parent: Element,
  parentBox: PageBox,
  context: ExtractionContext,
): TreeNode[] {
  return sortByPaintOrder(
    walkChildren(parent, parentBox, context),
    (child) => (context.flexItemHints.get(child.id) ?? IN_FLOW_HINT).paintLayer,
  );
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

  const node = buildNode(element, style, parentBox, context);
  if (node === null) {
    return [];
  }
  context.flexItemHints.set(node.id, readFlexItemHint(style));
  return [node];
}

function buildNode(
  element: Element,
  style: CSSStyleDeclaration,
  parentBox: PageBox,
  context: ExtractionContext,
): TreeNode | null {
  const box = pageBoxOf(element);
  if (element instanceof SVGSVGElement) {
    return hasArea(box) ? buildSvgNode(element, style, box, parentBox, context) : null;
  }
  if (element instanceof HTMLImageElement) {
    return hasArea(box) ? buildImageNode(element, style, box, parentBox, context) : null;
  }

  const frame = buildFrameNode(element, style, box, parentBox, context);
  frame.children = walkChildrenInPaintOrder(element, box, context);

  const isInvisibleLeaf = !hasArea(box) && frame.children.length === 0;
  if (isInvisibleLeaf) {
    return null;
  }
  layOutChildren(frame, style, context);
  return collapseWrapper(frame);
}

function layOutChildren(
  frame: FrameNode,
  style: CSSStyleDeclaration,
  context: ExtractionContext,
): void {
  const plan = planAutoLayout({
    frameSize: frame,
    style: readFlexContainerStyle(style),
    children: frame.children.map((child) => ({
      id: child.id,
      box: child,
      hint: context.flexItemHints.get(child.id) ?? IN_FLOW_HINT,
      fillableAxes: fillableAxesOf(child),
    })),
  });
  if (plan !== null) {
    applyAutoLayout(frame, plan);
  }
}
