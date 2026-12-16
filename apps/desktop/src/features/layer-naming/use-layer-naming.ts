import { useCallback, useRef, useState } from "react";
import { errorMessageOf } from "@/api/backend-error";
import { cancelLayerNaming, onLayerNamingProgress, suggestLayerNames } from "@/api/layer-naming";
import { useDesign } from "@/features/design/use-design";
import { useSettings } from "@/features/settings/use-settings";
import type { LayerNaming, LayerNamingState, NamingProgress } from "@/types";
import { acceptedNames, withToggled } from "./layer-naming";

const IDLE: LayerNamingState = { status: "idle" };
const STARTING: LayerNamingState = { status: "suggesting", progress: null, suggestions: [] };

function withProgress(current: LayerNamingState, progress: NamingProgress): LayerNamingState {
  if (current.status !== "suggesting") {
    return current;
  }
  return {
    status: "suggesting",
    progress,
    suggestions: [...current.suggestions, ...progress.newSuggestions],
  };
}

export function useLayerNaming(): LayerNaming {
  const { settings } = useSettings();
  const { applyLayerNames } = useDesign();
  const [state, setState] = useState<LayerNamingState>(IDLE);
  const latestRun = useRef(0);

  const suggest = useCallback(async () => {
    const run = latestRun.current + 1;
    latestRun.current = run;
    const isLatestRun = (): boolean => latestRun.current === run;

    setState(STARTING);
    const stopListening = await onLayerNamingProgress((progress) => {
      if (isLatestRun()) {
        setState((current) => withProgress(current, progress));
      }
    });
    try {
      const suggestions = await suggestLayerNames(settings.localEndpoint, settings.localModelId);
      if (isLatestRun()) {
        setState({ status: "reviewing", suggestions, rejectedIds: [] });
      }
    } catch (thrown) {
      if (isLatestRun()) {
        setState({ status: "failed", errorMessage: errorMessageOf(thrown) });
      }
    } finally {
      stopListening();
    }
  }, [settings.localEndpoint, settings.localModelId]);

  const stop = useCallback(() => {
    latestRun.current += 1;
    setState(IDLE);
    void cancelLayerNaming();
  }, []);

  const reviewWhatArrived = useCallback(() => {
    latestRun.current += 1;
    setState((current) =>
      current.status === "suggesting"
        ? { status: "reviewing", suggestions: current.suggestions, rejectedIds: [] }
        : current,
    );
    void cancelLayerNaming();
  }, []);

  const toggleSuggestion = useCallback((id: string) => {
    setState((current) =>
      current.status === "reviewing"
        ? { ...current, rejectedIds: withToggled(current.rejectedIds, id) }
        : current,
    );
  }, []);

  const applyAccepted = useCallback(async () => {
    if (state.status !== "reviewing") {
      return;
    }
    const names = acceptedNames(state.suggestions, state.rejectedIds);
    setState({ ...state, status: "applying" });
    try {
      await applyLayerNames(names);
      setState({ status: "applied", renamedCount: Object.keys(names).length });
    } catch (thrown) {
      setState({ status: "failed", errorMessage: errorMessageOf(thrown) });
    }
  }, [state, applyLayerNames]);

  return { state, suggest, stop, reviewWhatArrived, toggleSuggestion, applyAccepted };
}
