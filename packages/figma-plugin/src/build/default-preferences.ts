import type { BuildPreferences } from "../types/index.ts";

export const DEFAULT_PREFERENCES: BuildPreferences = {
  createsComponents: false,
  createsVariables: false,
  replacesPreviousImport: true,
  rootPlacement: "VIEWPORT_CENTER",
};
