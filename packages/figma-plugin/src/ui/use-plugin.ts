import { useCallback, useEffect, useReducer, useRef } from "react";
import type { Connection, PrepareOutcome, PullOutcome, UiState } from "../types/index.ts";
import { reportBuild } from "./bridge-client.ts";
import { onMainMessage, sendToMain } from "./plugin-channel.ts";
import { preparePastedDesign, pullDesign } from "./prepare-design.ts";
import {
  canConnect,
  connectionNoticeFor,
  INITIAL_UI_STATE,
  isBusy,
  reduceUiState,
} from "./ui-state.ts";

const AUTO_PULL_INTERVAL_IN_MILLISECONDS = 2_000;

export interface Plugin {
  state: UiState;
  editConnection: (connection: Connection) => void;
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
          dispatch({ type: "failed", messages: [message.message] });
          if (message.etag !== null) {
            void reportBuild(connection, message.etag, { error: message.message }, http);
          }
      }
    });
    sendToMain({ type: "loadConnection" });
    return stopListening;
  }, []);

  const startBuild = useCallback((outcome: PrepareOutcome | PullOutcome, isAutomatic: boolean) => {
    if (outcome.kind === "ready") {
      dispatch({ type: "buildStarted" });
      sendToMain({ type: "build", ...outcome.design });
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

  return { state, editConnection, pullLatest: () => void pull(false), buildPasted };
}
