import { describe, expect, it } from "vitest";
import { nodeAt } from "./hit-test.ts";
import { inspectedNode } from "./testing/builders.ts";

const page = inspectedNode({ id: "page", x: 0, y: 0, width: 400, height: 300 });
const card = inspectedNode({ id: "card", x: 20, y: 20, width: 200, height: 100 });
const title = inspectedNode({ id: "title", x: 30, y: 30, width: 100, height: 20 });
const badge = inspectedNode({ id: "badge", x: 180, y: 10, width: 60, height: 30 });
const nodes = [page, card, title, badge];

describe("nodeAt", () => {
  it("picks the innermost layer under the pointer", () => {
    expect(nodeAt(nodes, { x: 40, y: 40 })).toBe(title);
    expect(nodeAt(nodes, { x: 40, y: 80 })).toBe(card);
    expect(nodeAt(nodes, { x: 300, y: 250 })).toBe(page);
  });

  it("picks the layer painted last where two overlap", () => {
    expect(nodeAt(nodes, { x: 190, y: 25 })).toBe(badge);
  });

  it("treats the right and bottom edges as outside", () => {
    expect(nodeAt([card], { x: 220, y: 60 })).toBeNull();
    expect(nodeAt([card], { x: 60, y: 120 })).toBeNull();
    expect(nodeAt([card], { x: 20, y: 20 })).toBe(card);
  });

  it("finds nothing outside every layer", () => {
    expect(nodeAt(nodes, { x: 500, y: 10 })).toBeNull();
  });
});
