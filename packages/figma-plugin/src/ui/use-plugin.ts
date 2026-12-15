import { useCallback, useEffect, useReducer, useRef } from "react";
import type {
  BuildPreferences,
  Connection,
  PrepareOutcome,
  PullOutcome,
  UiState,
} from "../types/index.ts";
import { reportBuild } from "./bridge-client.ts";
import { onMainMessage, sendToMain } from "./plugin-channel.ts";
import { preparePastedDesign, pullDesign } from "./prepare-design.ts";
import {
  canConnect,
  connectionNoticeFor,
  failureMessages,
  INITIAL_UI_STATE,
  isBusy,
  reduceUiState,
} from "./ui-state.ts";

const AUTO_PULL_INTERVAL_IN_MILLISECONDS = 2_000;

export interface Plugin {
  state: UiState;
  editConnection: (connection: Connection) => void;
  editPreferences: (preferences: BuildPreferences) => void;
  pullLatest: () => void;
  buildPasted: (pastedJson: string) => void;
}

const http = (url: string, init?: RequestInit): Promise<Response> => fetch(url, init);

export function usePlugin(): Plugin {
  const [state, dispatch] = useReducer(reduceUiState, INITIAL_UI_STATE);
  const latestState = useRef(state);
  useEffect(() => {
    latestState.current = state;
  }, [state]);

  useEffect(() => {
    const stopListening = onMainMessage((message) => {
      const { connection } = latestState.current;
      switch (message.type) {
        case "connection":
          dispatch({ type: "connectionLoaded", connection: message.connection });
          return;
        case "preferences":
          dispatch({ type: "preferencesLoaded", preferences: message.preferences });
          return;
        case "progress":
          dispatch({ type: "progressed", progress: message });
          return;
        case "built":
          dispatch({ type: "built", etag: message.etag, report: message });
          if (message.etag !== null) {
            void reportBuild(connection, message.etag, message, http);
          }
          return;
        case "failed":
          dispatch({ type: "failed", messages: failureMessages(message) });
          if (message.etag !== null) {
            void reportBuild(connection, message.etag, { error: message.message }, http);
          }
      }
    });
    sendToMain({ type: "loadConnection" });
    sendToMain({ type: "loadPreferences" });
    return stopListening;
  }, []);

  const startBuild = useCallback((outcome: PrepareOutcome | PullOutcome, isAutomatic: boolean) => {
    if (outcome.kind === "ready") {
      dispatch({ type: "buildStarted" });
      const { preferences } = latestState.current;
      sendToMain({ type: "build", ...outcome.design, preferences });
    } else if (outcome.kind === "invalid") {
      dispatch({ type: "failed", messages: outcome.errors });
    } else {
      const staysQuiet = isAutomatic && outcome.kind !== "rejected";
      dispatch({
        type: "connectionNoticed",
        notice: staysQuiet ? null : connectionNoticeFor(outcome),
      });
    }
  }, []);

  const pull = useCallback(
    async (isAutomatic: boolean) => {
      const current = latestState.current;
      if (isBusy(current) || !canConnect(current.connection)) {
        return;
      }
      if (!isAutomatic) {
        dispatch({ type: "preparing" });
      }
      const knownEtag = isAutomatic ? current.lastBuiltEtag : null;
      startBuild(await pullDesign(current.connection, knownEtag, http), isAutomatic);
    },
    [startBuild],
  );

  const isAutoPulling = state.connection.autoPull && canConnect(state.connection);
  useEffect(() => {
    if (!isAutoPulling) {
      return;
    }
    const polling = setInterval(() => void pull(true), AUTO_PULL_INTERVAL_IN_MILLISECONDS);
    return () => {
      clearInterval(polling);
    };
  }, [isAutoPulling, pull]);

  const editConnection = useCallback((connection: Connection) => {
    dispatch({ type: "connectionEdited", connection });
    sendToMain({ type: "saveConnection", connection });
  }, []);

  const editPreferences = useCallback((preferences: BuildPreferences) => {
    dispatch({ type: "preferencesEdited", preferences });
    sendToMain({ type: "savePreferences", preferences });
  }, []);

  const buildPasted = useCallback(
    (pastedJson: string) => {
      const { connection } = latestState.current;
      dispatch({ type: "preparing" });
      const usableConnection = canConnect(connection) ? connection : null;
      void preparePastedDesign(pastedJson, usableConnection, http).then((outcome) => {
        startBuild(outcome, false);
      });
    },
    [startBuild],
  );

  return {
    state,
    editConnection,
    editPreferences,
    pullLatest: () => void pull(false),
    buildPasted,
  };
}
