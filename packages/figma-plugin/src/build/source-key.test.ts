import { describe, expect, it } from "vitest";
import { treeWith } from "../testing/tree-builders.ts";
import { sourceKeysOf } from "./source-key.ts";

describe("sourceKeysOf", () => {
  it("names each root by workspace and viewport width", () => {
    const tree = treeWith([]);
    tree.source.workspace = "landing";

    expect(sourceKeysOf(tree)).toEqual(["landing@1440"]);
  });

  it("falls back to the page title for a design without a workspace", () => {
    const tree = treeWith([]);
    tree.source.name = "Pricing";

    expect(sourceKeysOf(tree)).toEqual(["Pricing@1440"]);
  });

  it("still gives a key to a design that names neither", () => {
    expect(sourceKeysOf(treeWith([]))).toEqual(["untitled@1440"]);
  });
});
