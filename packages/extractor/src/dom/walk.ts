import type { FrameNode, Node as TreeNode } from "@markup2frame/schema/types";
import { hasArea, rotatedBounds } from "../geometry.ts";
import { applyAutoLayout } from "../layout/apply-auto-layout.ts";
import { fillableAxesOf } from "../layout/fillable-axes.ts";
import { sortByPaintOrder } from "../layout/paint-order.ts";
import { planAutoLayout } from "../layout/plan-auto-layout.ts";
import { planGridLayout } from "../layout/plan-grid-layout.ts";
import { collapseWrapper } from "../simplify/collapse-wrapper.ts";
import type {
  ExtractionContext,
  GridLayoutOutcome,
  LayoutChild,
  LayoutItemHint,
  PageBox,
} from "../types/index.ts";
import { buildControlText, isFormControl } from "./control-text.ts";
import { buildFrameNode, buildImageNode, buildSvgNode } from "./element-nodes.ts";
import { readFlexContainerStyle } from "./flex-styles.ts";
import { isGridContainer, readGridContainerStyle } from "./grid-styles.ts";
import { isIgnorableNode, isInlineContent } from "./inline-content.ts";
import { readLayoutItemHint, TEXT_ITEM_HINT } from "./layout-item-hint.ts";
import { pageBoxOf } from "./page-box.ts";
import { buildTextNode } from "./text-node.ts";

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
    (child) => (context.layoutItemHints.get(child.id) ?? TEXT_ITEM_HINT).paintLayer,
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

  const hint = readLayoutItemHint(element, style);
  const node = buildNode(element, style, hint, parentBox, context);
  if (node === null) {
    return [];
  }
  context.layoutItemHints.set(node.id, hint);
  return [node];
}

function buildNode(
  element: Element,
  style: CSSStyleDeclaration,
  hint: LayoutItemHint,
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
  if (isFormControl(element)) {
    const controlText = buildControlText(element, style, box, frame.id, context);
    frame.children = controlText === null ? [] : [controlText];
    return hasArea(box) ? collapseWrapper(frame) : null;
  }
  frame.children = walkChildrenInPaintOrder(element, box, context);

  const isInvisibleLeaf = !hasArea(box) && frame.children.length === 0;
  if (isInvisibleLeaf) {
    return null;
  }
  layOutChildren(frame, element, style, hint, context);
  return collapseWrapper(frame);
}

function layOutChildren(
  frame: FrameNode,
  element: Element,
  style: CSSStyleDeclaration,
  hint: LayoutItemHint,
  context: ExtractionContext,
): void {
  const children = frame.children.map((child): LayoutChild => ({
    id: child.id,
    box: child.rotation === undefined ? child : rotatedBounds(child, child.rotation),
    hint: context.layoutItemHints.get(child.id) ?? TEXT_ITEM_HINT,
    fillableAxes: fillableAxesOf(child),
  }));
  if (isGridContainer(style)) {
    const outcome = planGridLayout({
      frameSize: frame,
      ownSizes: hint.specifiedSizes,
      style: readGridContainerStyle(element, style),
      children,
    });
    applyGridOutcome(frame, outcome, context);
    return;
  }

  const plan = planAutoLayout({
    frameSize: frame,
    ownSizes: hint.specifiedSizes,
    style: readFlexContainerStyle(style),
    children,
    stacksBlockFlow: context.options.smartLayout,
  });
  if (plan !== null) {
    applyAutoLayout(frame, plan);
  }
}

function applyGridOutcome(
  frame: FrameNode,
  outcome: GridLayoutOutcome,
  context: ExtractionContext,
): void {
  if ("plan" in outcome) {
    applyAutoLayout(frame, outcome.plan);
  } else if (frame.children.length > 0) {
    context.warnGridFallback(frame.id, outcome.fallbackReason);
  }
}
