import type {
  AutoLayoutSpec,
  FlowLayoutSpec,
  GridLayoutSpec,
  GridTrackSpec,
  LayerSpec,
  PaddingSpec,
  ShapeSpec,
} from "../types/index.ts";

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
  if (layout.mode === "GRID") {
    applyGridLayout(frame, layout);
  } else {
    applyFlowLayout(frame, layout);
  }
  frame.strokesIncludedInLayout = true;
  applyPadding(frame, layout);
}

function applyFlowLayout(frame: FrameNode, layout: FlowLayoutSpec): void {
  frame.layoutMode = layout.mode;
  frame.primaryAxisSizingMode = layout.hugsPrimaryAxis ? "AUTO" : "FIXED";
  frame.counterAxisSizingMode = layout.hugsCounterAxis ? "AUTO" : "FIXED";
  frame.primaryAxisAlignItems = layout.primaryAxisAlignItems;
  frame.counterAxisAlignItems = layout.counterAxisAlignItems;
  frame.itemSpacing = layout.itemSpacing;

  if (layout.wraps) {
    frame.layoutWrap = "WRAP";
    if (layout.counterAxisSpacing !== null) {
      frame.counterAxisSpacing = layout.counterAxisSpacing;
    }
  }
}

function applyGridLayout(frame: FrameNode, layout: GridLayoutSpec): void {
  frame.layoutMode = "GRID";
  frame.layoutSizingHorizontal = "FIXED";
  frame.layoutSizingVertical = "FIXED";
  frame.gridColumnCount = layout.columns.length;
  frame.gridRowCount = layout.rows.length;
  frame.gridColumnGap = layout.columnGap;
  frame.gridRowGap = layout.rowGap;
  applyGridTracks(frame.gridColumnSizes, layout.columns);
  applyGridTracks(frame.gridRowSizes, layout.rows);
}

function applyGridTracks(tracks: GridTrackSize[], specs: GridTrackSpec[]): void {
  specs.forEach((spec, index) => {
    const track = tracks[index];
    if (track === undefined) {
      return;
    }
    track.type = spec.type;
    if (spec.type === "FIXED") {
      track.value = spec.size;
    }
    if (spec.type === "FLEX") {
      track.value = spec.share;
    }
  });
}

function applyPadding(frame: FrameNode, padding: PaddingSpec): void {
  frame.paddingTop = padding.paddingTop;
  frame.paddingRight = padding.paddingRight;
  frame.paddingBottom = padding.paddingBottom;
  frame.paddingLeft = padding.paddingLeft;
}
