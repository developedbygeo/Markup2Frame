import { describe, expect, it } from "vitest";
import type { LocalAgent, LocalModel } from "@/types";
import {
  buildLocalAgentLaunch,
  contextWarning,
  describeModel,
  LOCAL_AGENTS,
  pickInitialModelId,
} from "./local-agents";

const ENDPOINT = "http://localhost:1234";

function agent(kind: LocalAgent["kind"]): LocalAgent {
  const found = LOCAL_AGENTS.find((candidate) => candidate.kind === kind);
  if (found === undefined) {
    throw new Error(`No local agent of kind ${kind}`);
  }
  return found;
}

function model(overrides: Partial<LocalModel> = {}): LocalModel {
  return {
    id: "google/gemma-4-e4b",
    isLoaded: false,
    loadedContextLength: null,
    maxContextLength: 131_072,
    ...overrides,
  };
}

describe("buildLocalAgentLaunch", () => {
  it("starts Claude Code on the chosen model and points it at the local server", () => {
    expect(buildLocalAgentLaunch(agent("claude"), "google/gemma-4-e4b", ENDPOINT)).toEqual({
      title: "Claude Code · local",
      startupCommand: "claude --model google/gemma-4-e4b",
      localEndpoint: ENDPOINT,
    });
  });

  it("starts Codex in its open-source mode, which finds the local server itself", () => {
    expect(buildLocalAgentLaunch(agent("codex"), "openai/gpt-oss-20b", ENDPOINT)).toEqual({
      title: "Codex · local",
      startupCommand: "codex --oss -m openai/gpt-oss-20b",
      localEndpoint: null,
    });
  });

  it.each(["", "model; rm -rf ~", "model && calc", "$(whoami)", "two words", "`id`"])(
    "refuses the model id %j, which could run another command",
    (modelId) => {
      expect(buildLocalAgentLaunch(agent("claude"), modelId, ENDPOINT)).toBeNull();
    },
  );
});

describe("describeModel", () => {
  it("marks a model that is already loaded", () => {
    expect(describeModel(model({ isLoaded: true }))).toBe("google/gemma-4-e4b (loaded)");
  });

  it("shows only the id of a model that is not loaded", () => {
    expect(describeModel(model())).toBe("google/gemma-4-e4b");
  });
});

describe("contextWarning", () => {
  it("warns when the loaded context is too small for an agent", () => {
    const warning = contextWarning(model({ isLoaded: true, loadedContextLength: 8192 }));

    expect(warning).toMatch(/context of 8192 tokens/);
  });

  it("does not warn when the loaded context is large enough", () => {
    expect(contextWarning(model({ isLoaded: true, loadedContextLength: 32_768 }))).toBeNull();
  });

  it("does not warn about a model whose loaded context is unknown", () => {
    expect(contextWarning(model())).toBeNull();
  });
});

describe("pickInitialModelId", () => {
  const models = [model({ id: "first" }), model({ id: "loaded", isLoaded: true })];

  it("prefers the model used last time", () => {
    expect(pickInitialModelId(models, "first")).toBe("first");
  });

  it("falls back to a loaded model when the remembered one is gone", () => {
    expect(pickInitialModelId(models, "deleted")).toBe("loaded");
  });

  it("falls back to the first model when none is loaded", () => {
    expect(pickInitialModelId([model({ id: "first" }), model({ id: "second" })], null)).toBe(
      "first",
    );
  });

  it("picks nothing when there are no models", () => {
    expect(pickInitialModelId([], "first")).toBeNull();
  });
});
