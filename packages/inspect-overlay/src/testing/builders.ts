import type { InspectedNode } from "../types/index.ts";

export function inspectedNode(overrides: Partial<InspectedNode> = {}): InspectedNode {
  return {
    id: "n1",
    kind: "Frame",
    name: "div.card",
    x: 0,
    y: 0,
    width: 100,
    height: 50,
    details: [],
    warnings: [],
    ...overrides,
  };
}
