import { describe, expect, it } from "vitest";
import type { UiEvent, UiState } from "../types/index.ts";
import {
  builtSummary,
  canConnect,
  connectionNoticeFor,
  DEFAULT_CONNECTION,
  failureMessages,
  INITIAL_UI_STATE,
  isBusy,
  reduceUiState,
  tokenLengthHint,
} from "./ui-state.ts";

const SAVED_CONNECTION = { port: 48125, token: "saved-token", autoPull: true };
const REPORT = { nodeCount: 12, componentCount: 0, variableCount: 0, warnings: [] };

function after(...events: UiEvent[]): UiState {
  return events.reduce(reduceUiState, INITIAL_UI_STATE);
}

describe("connection", () => {
  it("starts with the first port and no token", () => {
    expect(INITIAL_UI_STATE.connection).toEqual({ port: 48123, token: "", autoPull: false });
  });

  it("uses the saved connection once it was loaded", () => {
    const state = after({ type: "connectionLoaded", connection: SAVED_CONNECTION });

    expect(state).toMatchObject({ connection: SAVED_CONNECTION, hasLoadedConnection: true });
  });

  it("keeps the defaults when nothing was saved", () => {
    const state = after({ type: "connectionLoaded", connection: null });

    expect(state).toMatchObject({ connection: DEFAULT_CONNECTION, hasLoadedConnection: true });
  });

  it("clears an old notice when the connection is edited", () => {
    const state = after(
      { type: "connectionNoticed", notice: "The app rejected the token." },
      { type: "connectionEdited", connection: SAVED_CONNECTION },
    );

    expect(state.connectionNotice).toBeNull();
  });

  it("can only connect once a token was entered", () => {
    expect(canConnect(DEFAULT_CONNECTION)).toBe(false);
    expect(canConnect({ ...DEFAULT_CONNECTION, token: "   " })).toBe(false);
    expect(canConnect(SAVED_CONNECTION)).toBe(true);
  });
});

describe("tokenLengthHint", () => {
  it("says nothing about an empty field or a token of the right length", () => {
    expect(tokenLengthHint("")).toBeNull();
    expect(tokenLengthHint("x".repeat(43))).toBeNull();
  });

  it("points out a pasted value that cannot be a token", () => {
    expect(tokenLengthHint("x".repeat(28))).toMatch(/has 43 characters, but this has 28/);
  });
});

describe("building", () => {
  it("is busy while getting and building a design", () => {
    expect(isBusy(after({ type: "preparing" }))).toBe(true);
    expect(isBusy(after({ type: "preparing" }, { type: "buildStarted" }))).toBe(true);
    expect(isBusy(INITIAL_UI_STATE)).toBe(false);
  });

  it("shows progress as it arrives", () => {
    const progress = { builtNodes: 200, totalNodes: 450 };

    const state = after({ type: "buildStarted" }, { type: "progressed", progress });

    expect(state.phase).toEqual({ name: "building", progress });
  });

  it("remembers which design it built, so it is not built again", () => {
    const state = after({ type: "buildStarted" }, { type: "built", etag: '"abc"', report: REPORT });

    expect(state.phase).toEqual({ name: "built", report: REPORT });
    expect(state.lastBuiltEtag).toBe('"abc"');
    expect(isBusy(state)).toBe(false);
  });

  it("keeps the last pulled design in mind after building a pasted one", () => {
    const state = after(
      { type: "built", etag: '"abc"', report: REPORT },
      { type: "built", etag: null, report: REPORT },
    );

    expect(state.lastBuiltEtag).toBe('"abc"');
  });

  it("shows why a build failed", () => {
    const state = after({ type: "preparing" }, { type: "failed", messages: ["Not valid JSON."] });

    expect(state.phase).toEqual({ name: "failed", messages: ["Not valid JSON."] });
  });

  it("stops waiting when the app had nothing to give", () => {
    const state = after(
      { type: "preparing" },
      { type: "connectionNoticed", notice: "The app has not sent a design yet." },
    );

    expect(state.phase).toEqual({ name: "idle" });
    expect(state.connectionNotice).toBe("The app has not sent a design yet.");
  });

  it("keeps the last result on screen when a background check finds nothing new", () => {
    const state = after(
      { type: "built", etag: '"abc"', report: REPORT },
      { type: "connectionNoticed", notice: null },
    );

    expect(state.phase.name).toBe("built");
  });
});

describe("connectionNoticeFor", () => {
  it.each([
    ["rejected", /rejected the token/],
    ["unreachable", /not answering/],
    ["nothingSent", /has not sent a design/],
    ["unchanged", /already built/],
  ] as const)("explains %s", (kind, expected) => {
    expect(connectionNoticeFor({ kind })).toMatch(expected);
  });

  it("has nothing to say about a design that is ready or invalid", () => {
    expect(connectionNoticeFor({ kind: "invalid", errors: [] })).toBeNull();
  });
});

describe("build preferences", () => {
  it("starts with the experiments off and replacing switched on", () => {
    expect(INITIAL_UI_STATE.preferences).toEqual({
      createsComponents: false,
      createsVariables: false,
      replacesPreviousImport: true,
      rootPlacement: "VIEWPORT_CENTER",
    });
  });

  it("uses the stored preferences once they are loaded", () => {
    const stored = { createsComponents: true, rootPlacement: "BESIDE_SELECTION" as const };

    const state = reduceUiState(INITIAL_UI_STATE, {
      type: "preferencesLoaded",
      preferences: stored,
    });

    expect(state.preferences).toEqual({ ...INITIAL_UI_STATE.preferences, ...stored });
  });

  it("keeps the defaults for what an older version did not store", () => {
    const state = reduceUiState(INITIAL_UI_STATE, { type: "preferencesLoaded", preferences: {} });

    expect(state.preferences).toEqual(INITIAL_UI_STATE.preferences);
  });

  it("takes an edit at once", () => {
    const preferences = { ...INITIAL_UI_STATE.preferences, replacesPreviousImport: false };

    const state = reduceUiState(INITIAL_UI_STATE, { type: "preferencesEdited", preferences });

    expect(state.preferences).toEqual(preferences);
  });
});

describe("failureMessages", () => {
  it("shows the reason", () => {
    expect(failureMessages({ message: "Too many layers.", keptPartialImport: false })).toEqual([
      "Too many layers.",
    ]);
  });

  it("says where the layers built so far were kept", () => {
    const messages = failureMessages({ message: "A layer failed.", keptPartialImport: true });

    expect(messages).toHaveLength(2);
    expect(messages[1]).toContain("partial import");
  });
});

describe("builtSummary", () => {
  it("counts the layers", () => {
    expect(builtSummary({ ...REPORT, nodeCount: 1 })).toBe("Built 1 layer.");
    expect(builtSummary(REPORT)).toBe("Built 12 layers.");
  });

  it("mentions components and variables when some were made", () => {
    expect(builtSummary({ ...REPORT, componentCount: 1 })).toBe("Built 12 layers and 1 component.");
    expect(builtSummary({ ...REPORT, componentCount: 2, variableCount: 5 })).toBe(
      "Built 12 layers, 2 components and 5 variables.",
    );
  });
});
