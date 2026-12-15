import type { Point } from "../types/index.ts";

const SOURCE_KEY = "m2f-source";
const COMPONENTS_OF_KEY = "m2f-components-of";

export function tagImport(root: SceneNode, sourceKey: string): void {
  root.setPluginData(SOURCE_KEY, sourceKey);
}

export function tagComponents(components: SceneNode[], sourceKeys: string[]): void {
  for (const component of components) {
    component.setPluginData(COMPONENTS_OF_KEY, JSON.stringify(sourceKeys));
  }
}

export function findPreviousImports(sourceKeys: string[]): (SceneNode | null)[] {
  const topLevelLayers = figma.currentPage.children;
  return sourceKeys.map(
    (sourceKey) =>
      topLevelLayers.find((layer) => layer.getPluginData(SOURCE_KEY) === sourceKey) ?? null,
  );
}

export function positionsOf(layers: (SceneNode | null)[]): (Point | null)[] {
  return layers.map((layer) => (layer === null ? null : { x: layer.x, y: layer.y }));
}

export async function removePreviousImports(
  previousImports: (SceneNode | null)[],
  sourceKeys: string[],
  keptLayers: SceneNode[],
): Promise<void> {
  for (const previousImport of previousImports) {
    if (previousImport !== null && !previousImport.removed) {
      previousImport.remove();
    }
  }

  const serializedKeys = JSON.stringify(sourceKeys);
  for (const layer of figma.currentPage.children) {
    const isLeftoverComponent =
      layer.type === "COMPONENT" &&
      layer.getPluginData(COMPONENTS_OF_KEY) === serializedKeys &&
      !keptLayers.includes(layer);
    if (isLeftoverComponent && (await layer.getInstancesAsync()).length === 0) {
      layer.remove();
    }
  }
}
