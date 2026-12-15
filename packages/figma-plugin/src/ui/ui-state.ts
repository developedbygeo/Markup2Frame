import type { BuildReport, Connection, PullOutcome, UiEvent, UiState } from "../types/index.ts";
import { DEFAULT_PREFERENCES } from "../build/default-preferences.ts";
import { BRIDGE_PORTS } from "./bridge-client.ts";

const DEFAULT_PORT = BRIDGE_PORTS[0] ?? 48123;
const TOKEN_LENGTH = 43;

export const DEFAULT_CONNECTION: Connection = { port: DEFAULT_PORT, token: "", autoPull: false };

export const INITIAL_UI_STATE: UiState = {
  connection: DEFAULT_CONNECTION,
  preferences: DEFAULT_PREFERENCES,
  hasLoadedConnection: false,
  phase: { name: "idle" },
  lastBuiltEtag: null,
  connectionNotice: null,
};

export function reduceUiState(state: UiState, event: UiEvent): UiState {
  switch (event.type) {
    case "connectionLoaded":
      return {
        ...state,
        connection: event.connection ?? state.connection,
        hasLoadedConnection: true,
      };
    case "connectionEdited":
      return { ...state, connection: event.connection, connectionNotice: null };
    case "preferencesLoaded":
      return { ...state, preferences: { ...state.preferences, ...event.preferences } };
    case "preferencesEdited":
      return { ...state, preferences: event.preferences };
    case "preparing":
      return { ...state, phase: { name: "preparing" }, connectionNotice: null };
    case "buildStarted":
      return { ...state, phase: { name: "building", progress: null } };
    case "progressed":
      return { ...state, phase: { name: "building", progress: event.progress } };
    case "built":
      return {
        ...state,
        phase: { name: "built", report: event.report },
        lastBuiltEtag: event.etag ?? state.lastBuiltEtag,
      };
    case "failed":
      return { ...state, phase: { name: "failed", messages: event.messages } };
    case "connectionNoticed":
      return { ...state, connectionNotice: event.notice, phase: idleUnlessShowingResult(state) };
  }
}

export function isBusy(state: UiState): boolean {
  return state.phase.name === "preparing" || state.phase.name === "building";
}

export function canConnect(connection: Connection): boolean {
  return connection.token.trim() !== "";
}

export function tokenLengthHint(token: string): string | null {
  if (token === "" || token.length === TOKEN_LENGTH) {
    return null;
  }
  return `A token has ${TOKEN_LENGTH} characters, but this has ${token.length}. Use the Copy button in the app's settings and paste again.`;
}

export function builtSummary(report: BuildReport): string {
  const parts = [
    countOf(report.nodeCount, "layer"),
    ...(report.componentCount > 0 ? [countOf(report.componentCount, "component")] : []),
    ...(report.variableCount > 0 ? [countOf(report.variableCount, "variable")] : []),
  ];
  const lastPart = parts.pop() ?? "";
  return parts.length === 0 ? `Built ${lastPart}.` : `Built ${parts.join(", ")} and ${lastPart}.`;
}

function countOf(count: number, singular: string): string {
  return count === 1 ? `1 ${singular}` : `${count} ${singular}s`;
}

export function failureMessages(failure: {
  message: string;
  keptPartialImport: boolean;
}): string[] {
  return failure.keptPartialImport
    ? [failure.message, "What was built so far is in the frame “⚠ partial import”."]
    : [failure.message];
}

export function connectionNoticeFor(outcome: PullOutcome): string | null {
  switch (outcome.kind) {
    case "rejected":
      return "The app rejected the token. Copy the current token from the app's settings and paste it here.";
    case "unreachable":
      return "The app is not answering on this port. Check that Markup2Frame is running and that the port matches its settings.";
    case "nothingSent":
      return "The app has not sent a design yet. Click Send to Figma in the app.";
    case "unchanged":
      return "This design is already built. Send a new one from the app.";
    case "ready":
    case "invalid":
      return null;
  }
}

function idleUnlessShowingResult(state: UiState): UiState["phase"] {
  return state.phase.name === "preparing" ? { name: "idle" } : state.phase;
}
