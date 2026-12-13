import type { Connection } from "../types/index.ts";

const STORAGE_KEY = "connection";

export async function loadConnection(): Promise<Connection | null> {
  const stored: unknown = await figma.clientStorage.getAsync(STORAGE_KEY);
  return isConnection(stored) ? stored : null;
}

export function saveConnection(connection: Connection): Promise<void> {
  return figma.clientStorage.setAsync(STORAGE_KEY, connection);
}

function isConnection(value: unknown): value is Connection {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.port === "number" &&
    typeof candidate.token === "string" &&
    typeof candidate.autoPull === "boolean"
  );
}
