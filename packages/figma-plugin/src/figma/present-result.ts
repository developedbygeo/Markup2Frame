import { boundsOf, GAP_BETWEEN_ROOTS, planRootPositions } from "../build/root-positions.ts";
import type { PlacementAnchor, Point, RootPlacement } from "../types/index.ts";

const GAP_BETWEEN_COMPONENTS = 40;

export function anchorFor(rootPlacement: RootPlacement): PlacementAnchor {
  const selectionBounds = boundsOf([...figma.currentPage.selection]);
  if (rootPlacement === "BESIDE_SELECTION" && selectionBounds !== null) {
    return { kind: "BESIDE", bounds: selectionBounds };
  }
  return { kind: "CENTER", center: figma.viewport.center };
}

export function presentRoots(
  roots: SceneNode[],
  previousPositions: (Point | null)[],
  anchor: PlacementAnchor,
): void {
  const positions = planRootPositions(roots, previousPositions, anchor);
  roots.forEach((root, index) => {
    const position = positions[index];
    if (position !== undefined) {
      root.x = position.x;
      root.y = position.y;
    }
  });

  figma.currentPage.selection = roots;
  figma.viewport.scrollAndZoomIntoView(roots);
}

export function presentComponents(components: SceneNode[], roots: SceneNode[]): void {
  const rootBounds = boundsOf(roots);
  if (rootBounds === null) {
    return;
  }

  let nextLeft = rootBounds.x;
  for (const component of components) {
    component.x = nextLeft;
    component.y = rootBounds.y + rootBounds.height + GAP_BETWEEN_ROOTS;
    nextLeft += component.width + GAP_BETWEEN_COMPONENTS;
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
