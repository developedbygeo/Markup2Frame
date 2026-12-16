import { parseTree } from "@markup2frame/schema";
import type { DesignTree } from "@markup2frame/schema/types";
import flexLayoutFixture from "../../../../fixtures/flex-layout/tree.json" with { type: "json" };

export function toolbarTree(): DesignTree {
  const parsed = parseTree(flexLayoutFixture);
  if (!parsed.ok) {
    throw new Error(
      `The flex-layout fixture is not a valid Design Tree: ${parsed.errors.join("; ")}`,
    );
  }
  return parsed.tree;
}
