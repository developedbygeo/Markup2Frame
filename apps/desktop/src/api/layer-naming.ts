import type { DesignTree } from "@markup2frame/schema/types";
import type { UnlistenFn } from "@tauri-apps/api/event";
import { listen } from "@tauri-apps/api/event";
import type { NameSuggestion, NamingProgress } from "@/types";
import { callBackend } from "./call-backend";

const PROGRESS_EVENT = "layer-naming://progress";

export function suggestLayerNames(endpoint: string, model: string): Promise<NameSuggestion[]> {
  return callBackend<NameSuggestion[]>("layer_names_suggest", { endpoint, model });
}

export function cancelLayerNaming(): Promise<void> {
  return callBackend("layer_names_cancel");
}

export function applyLayerNames(names: Record<string, string>): Promise<DesignTree> {
  return callBackend<DesignTree>("layer_names_apply", { names });
}

export function onLayerNamingProgress(
  handleProgress: (progress: NamingProgress) => void,
): Promise<UnlistenFn> {
  return listen<NamingProgress>(PROGRESS_EVENT, (event) => {
    handleProgress(event.payload);
  });
}
