import type { Node } from "@markup2frame/schema/types";
import type { FailedLayer } from "../types/index.ts";

export class BuildFailure extends Error {
  readonly failedLayer: FailedLayer;

  constructor(node: Node, cause: unknown) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    super(`The layer "${node.name}" could not be built: ${reason}`);
    this.name = "BuildFailure";
    this.failedLayer = { id: node.id, name: node.name };
  }
}

export function failedLayerOf(thrown: unknown): FailedLayer | null {
  return thrown instanceof BuildFailure ? thrown.failedLayer : null;
}
