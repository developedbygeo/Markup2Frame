const IN_FLOW_LAYER = 0;
const OUT_OF_FLOW_LAYER = 1;
const OUT_OF_FLOW_POSITIONS = new Set(["absolute", "fixed"]);

export function paintLayerOf(cssPosition: string, cssZIndex: string): number {
  if (cssPosition === "static") {
    return IN_FLOW_LAYER;
  }

  const zIndex = Number(cssZIndex);
  const hasOwnLayer = cssZIndex !== "auto" && Number.isFinite(zIndex) && zIndex !== 0;
  if (hasOwnLayer) {
    return zIndex < 0 ? zIndex : OUT_OF_FLOW_LAYER + zIndex;
  }
  return OUT_OF_FLOW_POSITIONS.has(cssPosition) ? OUT_OF_FLOW_LAYER : IN_FLOW_LAYER;
}

export function sortByPaintOrder<Item>(
  items: Item[],
  paintLayerOfItem: (item: Item) => number,
): Item[] {
  return items
    .map((item, domOrder) => ({ item, domOrder, layer: paintLayerOfItem(item) }))
    .sort((first, second) => first.layer - second.layer || first.domOrder - second.domOrder)
    .map(({ item }) => item);
}
