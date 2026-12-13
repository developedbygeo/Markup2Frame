export interface Settings {
  viewportWidth: number;
  workspacesFolder: string;
  localEndpoint: string;
  localModelId: string;
}

export interface SettingsContextValue {
  settings: Settings;
  saveSettings: (settings: Settings) => void;
}

export interface BridgeToken {
  value: string;
  isSaved: boolean;
}
