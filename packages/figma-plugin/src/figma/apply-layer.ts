import type { AutoLayoutSpec, LayerSpec, ShapeSpec } from "../types/index.ts";

const SMALLEST_SIZE_FIGMA_ACCEPTS = 0.01;

type ShapeNode = FrameNode | RectangleNode;

export function applyLayer(node: SceneNode & LayoutMixin & BlendMixin, spec: LayerSpec): void {
  node.name = spec.name;
  node.visible = spec.isVisible;
  node.effects = spec.effects;
  if (spec.opacity !== null) {
    node.opacity = spec.opacity;
  }
  if (spec.blendMode !== null) {
    node.blendMode = spec.blendMode;
  }
}

export function resizeTo(node: LayoutMixin, width: number, height: number): void {
  node.resize(
    Math.max(width, SMALLEST_SIZE_FIGMA_ACCEPTS),
    Math.max(height, SMALLEST_SIZE_FIGMA_ACCEPTS),
  );
}

export function applyShape(node: ShapeNode, spec: ShapeSpec): void {
  applyLayer(node, spec);
  node.fills = spec.fills;

  if (spec.stroke !== null) {
    node.strokes = spec.stroke.paints;
    node.strokeAlign = spec.stroke.align;
    node.strokeTopWeight = spec.stroke.top;
    node.strokeRightWeight = spec.stroke.right;
    node.strokeBottomWeight = spec.stroke.bottom;
    node.strokeLeftWeight = spec.stroke.left;
    node.dashPattern = spec.stroke.dashPattern;
  }
  if (spec.corners !== null) {
    node.topLeftRadius = spec.corners.topLeft;
    node.topRightRadius = spec.corners.topRight;
    node.bottomRightRadius = spec.corners.bottomRight;
    node.bottomLeftRadius = spec.corners.bottomLeft;
  }
}

export function applyAutoLayout(frame: FrameNode, layout: AutoLayoutSpec): void {
  frame.layoutMode = layout.mode;
  frame.strokesIncludedInLayout = true;
  frame.primaryAxisSizingMode = layout.hugsPrimaryAxis ? "AUTO" : "FIXED";
  frame.counterAxisSizingMode = layout.hugsCounterAxis ? "AUTO" : "FIXED";
  frame.primaryAxisAlignItems = layout.primaryAxisAlignItems;
  frame.counterAxisAlignItems = layout.counterAxisAlignItems;
  frame.itemSpacing = layout.itemSpacing;
  frame.paddingTop = layout.paddingTop;
  frame.paddingRight = layout.paddingRight;
  frame.paddingBottom = layout.paddingBottom;
  frame.paddingLeft = layout.paddingLeft;

  if (layout.wraps) {
    frame.layoutWrap = "WRAP";
    if (layout.counterAxisSpacing !== null) {
      frame.counterAxisSpacing = layout.counterAxisSpacing;
    }
  }
}
