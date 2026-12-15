const PARTIAL_IMPORT_NAME = "⚠ partial import";
const GAP_BETWEEN_PIECES = 40;

export function keepPartialImport(createdNodes: SceneNode[]): FrameNode | null {
  const looseLayers = createdNodes.filter(
    (node) => !node.removed && node.parent === figma.currentPage,
  );
  if (looseLayers.length === 0) {
    return null;
  }

  const container = figma.createFrame();
  container.name = PARTIAL_IMPORT_NAME;
  container.fills = [];
  container.clipsContent = false;

  let nextLeft = 0;
  let tallestHeight = 0;
  for (const layer of looseLayers) {
    container.appendChild(layer);
    layer.x = nextLeft;
    layer.y = 0;
    nextLeft += layer.width + GAP_BETWEEN_PIECES;
    tallestHeight = Math.max(tallestHeight, layer.height);
  }
  container.resize(Math.max(1, nextLeft - GAP_BETWEEN_PIECES), Math.max(1, tallestHeight));
  return container;
}
