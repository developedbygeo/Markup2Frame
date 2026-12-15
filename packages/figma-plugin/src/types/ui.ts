import type { BuildPreferences, BuildProgress, BuildWarning } from "./build.ts";
import type { Connection, PreparedDesign } from "./messages.ts";

export type HttpFetch = (url: string, init?: RequestInit) => Promise<Response>;

export type PullOutcome =
  | { kind: "ready"; design: PreparedDesign }
  | { kind: "unchanged" }
  | { kind: "nothingSent" }
  | { kind: "rejected" }
  | { kind: "unreachable" }
  | { kind: "invalid"; errors: string[] };

export type PrepareOutcome =
  { kind: "ready"; design: PreparedDesign } | { kind: "invalid"; errors: string[] };

export interface BuildReport {
  nodeCount: number;
  componentCount: number;
  variableCount: number;
  warnings: BuildWarning[];
}

export type BuildPhase =
  | { name: "idle" }
  | { name: "preparing" }
  | { name: "building"; progress: BuildProgress | null }
  | { name: "built"; report: BuildReport }
  | { name: "failed"; messages: string[] };

export interface UiState {
  connection: Connection;
  preferences: BuildPreferences;
  hasLoadedConnection: boolean;
  phase: BuildPhase;
  lastBuiltEtag: string | null;
  connectionNotice: string | null;
}

export type UiEvent =
  | { type: "connectionLoaded"; connection: Connection | null }
  | { type: "connectionEdited"; connection: Connection }
  | { type: "preferencesLoaded"; preferences: Partial<BuildPreferences> }
  | { type: "preferencesEdited"; preferences: BuildPreferences }
  | { type: "preparing" }
  | { type: "buildStarted" }
  | { type: "progressed"; progress: BuildProgress }
  | { type: "built"; etag: string | null; report: BuildReport }
  | { type: "failed"; messages: string[] }
  | { type: "connectionNoticed"; notice: string | null };
