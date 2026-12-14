import type { InspectedNode, OverlayMessage } from "./types/index.ts";

type UnknownRecord = Record<string, unknown>;

export function parseOverlayMessage(data: unknown): OverlayMessage | null {
  if (!isRecord(data)) {
    return null;
  }

  switch (data.type) {
    case "m2f:stop":
      return { type: "m2f:stop" };
    case "m2f:focus":
      return typeof data.nodeId === "string" ? { type: "m2f:focus", nodeId: data.nodeId } : null;
    case "m2f:inspect":
      return parseInspectMessage(data);
    default:
      return null;
  }
}

function parseInspectMessage(data: UnknownRecord): OverlayMessage | null {
  const { nodes, scale } = data;
  const isUsableScale = isFiniteNumber(scale) && scale > 0;
  if (!isUsableScale || !Array.isArray(nodes) || !nodes.every(isInspectedNode)) {
    return null;
  }
  return { type: "m2f:inspect", nodes, scale };
}

function isInspectedNode(candidate: unknown): candidate is InspectedNode {
  if (!isRecord(candidate)) {
    return false;
  }
  const hasBox = [candidate.x, candidate.y, candidate.width, candidate.height].every(
    isFiniteNumber,
  );
  const hasLabels = [candidate.id, candidate.kind, candidate.name].every(isString);
  return hasBox && hasLabels && isStringList(candidate.details) && isStringList(candidate.warnings);
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString);
}
