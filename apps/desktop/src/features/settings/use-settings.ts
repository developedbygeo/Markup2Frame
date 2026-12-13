import { use } from "react";
import type { SettingsContextValue } from "@/types";
import { SettingsContext } from "./settings-context";

export function useSettings(): SettingsContextValue {
  const context = use(SettingsContext);
  if (context === null) {
    throw new Error("useSettings must be used inside a SettingsProvider");
  }
  return context;
}
