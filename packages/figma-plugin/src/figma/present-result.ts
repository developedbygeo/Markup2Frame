const GAP_BETWEEN_ROOTS = 100;

export function presentRoots(roots: SceneNode[]): void {
  const totalWidth =
    roots.reduce((width, root) => width + root.width, 0) + GAP_BETWEEN_ROOTS * (roots.length - 1);
  const tallestHeight = Math.max(0, ...roots.map((root) => root.height));
  const { center } = figma.viewport;

  let left = center.x - totalWidth / 2;
  for (const root of roots) {
    root.x = Math.round(left);
    root.y = Math.round(center.y - tallestHeight / 2);
    left += root.width + GAP_BETWEEN_ROOTS;
  }

  figma.currentPage.selection = roots;
  figma.viewport.scrollAndZoomIntoView(roots);
}

export function removeUnfinishedLayers(createdNodes: SceneNode[]): void {
  for (const node of createdNodes) {
    if (!node.removed) {
      node.remove();
    }
  }
}

export function summarise(nodeCount: number, warningCount: number): string {
  const layers = nodeCount === 1 ? "1 layer" : `${nodeCount} layers`;
  if (warningCount === 0) {
    return `Built ${layers}.`;
  }
  const warnings = warningCount === 1 ? "1 warning" : `${warningCount} warnings`;
  return `Built ${layers} with ${warnings}.`;
}
