import type { BuildPreferences } from "../types/index.ts";

const STORAGE_KEY = "buildPreferences";

export async function loadPreferences(): Promise<BuildPreferences | null> {
  const stored: unknown = await figma.clientStorage.getAsync(STORAGE_KEY);
  return isBuildPreferences(stored) ? stored : null;
}

export function savePreferences(preferences: BuildPreferences): Promise<void> {
  return figma.clientStorage.setAsync(STORAGE_KEY, preferences);
}

function isBuildPreferences(value: unknown): value is BuildPreferences {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.createsComponents === "boolean" &&
    typeof candidate.createsVariables === "boolean"
  );
}
