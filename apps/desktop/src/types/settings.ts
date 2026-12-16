export interface Settings {
  viewportWidths: number[];
  smartLayout: boolean;
  workspacesFolder: string;
  localEndpoint: string;
  localModelId: string;
  layerNaming: boolean;
}

export type WidthAddition = { ok: true; widths: number[] } | { ok: false; message: string };

export interface SettingsContextValue {
  settings: Settings;
  saveSettings: (settings: Settings) => void;
}

export interface BridgeToken {
  value: string;
  isSaved: boolean;
}
