export interface LocalModel {
  id: string;
  isLoaded: boolean;
  loadedContextLength: number | null;
  maxContextLength: number | null;
}

export type LocalAgentKind = "claude" | "codex";

export interface LocalAgent {
  kind: LocalAgentKind;
  label: string;
  program: string;
  installCommand: string;
}

export interface LocalAgentLaunch {
  title: string;
  startupCommand: string;
  localEndpoint: string | null;
}

export type LocalModelsState =
  | { status: "loading" }
  | { status: "failed"; errorMessage: string }
  | { status: "ready"; models: LocalModel[] };

export interface LocalModelsQuery {
  state: LocalModelsState;
  retry: () => void;
}
