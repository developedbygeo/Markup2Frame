import type { BuildPreferences, RootPlacement } from "../types/index.ts";

const STORAGE_KEY = "buildPreferences";
const ROOT_PLACEMENTS: readonly string[] = ["VIEWPORT_CENTER", "BESIDE_SELECTION"];

export async function loadPreferences(): Promise<Partial<BuildPreferences>> {
  const stored: unknown = await figma.clientStorage.getAsync(STORAGE_KEY);
  if (typeof stored !== "object" || stored === null) {
    return {};
  }
  const candidate = stored as Record<string, unknown>;
  return {
    ...storedSwitch(candidate, "createsComponents"),
    ...storedSwitch(candidate, "createsVariables"),
    ...storedSwitch(candidate, "replacesPreviousImport"),
    ...(isRootPlacement(candidate.rootPlacement) ? { rootPlacement: candidate.rootPlacement } : {}),
  };
}

export function savePreferences(preferences: BuildPreferences): Promise<void> {
  return figma.clientStorage.setAsync(STORAGE_KEY, preferences);
}

type SwitchName = "createsComponents" | "createsVariables" | "replacesPreviousImport";

function storedSwitch(
  candidate: Record<string, unknown>,
  name: SwitchName,
): Partial<BuildPreferences> {
  const value = candidate[name];
  return typeof value === "boolean" ? { [name]: value } : {};
}

function isRootPlacement(value: unknown): value is RootPlacement {
  return typeof value === "string" && ROOT_PLACEMENTS.includes(value);
}
