import type { LayerPath } from "../types/index.ts";

export function layerAt(instance: SceneNode, path: LayerPath): SceneNode | null {
  let layer: SceneNode = instance;
  for (const childIndex of path) {
    const child = "children" in layer ? layer.children[childIndex] : undefined;
    if (child === undefined) {
      return null;
    }
    layer = child;
  }
  return layer;
}
