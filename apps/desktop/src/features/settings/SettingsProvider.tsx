import type { ReactNode } from "react";
import { useCallback, useMemo, useState } from "react";
import type { Settings, SettingsContextValue } from "@/types";
import { loadSettings, storeSettings } from "./settings";
import { SettingsContext } from "./settings-context";

interface SettingsProviderProps {
  children: ReactNode;
}

export function SettingsProvider({ children }: SettingsProviderProps) {
  const [settings, setSettings] = useState(() => loadSettings(localStorage));

  const saveSettings = useCallback((updated: Settings) => {
    storeSettings(localStorage, updated);
    setSettings(updated);
  }, []);

  const value = useMemo<SettingsContextValue>(
    () => ({ settings, saveSettings }),
    [settings, saveSettings],
  );

  return <SettingsContext value={value}>{children}</SettingsContext>;
}
