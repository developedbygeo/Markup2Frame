import type { LocalAgent, LocalAgentLaunch, LocalModel } from "@/types";

export const DEFAULT_LOCAL_ENDPOINT = "http://localhost:1234";

export const LOCAL_AGENTS: LocalAgent[] = [
  {
    kind: "claude",
    label: "Claude Code · local",
    program: "claude",
    installCommand: "npm install -g @anthropic-ai/claude-code",
  },
  {
    kind: "codex",
    label: "Codex · local",
    program: "codex",
    installCommand: "npm install -g @openai/codex",
  },
];

const SAFE_MODEL_ID = /^[\w.\-/:@]+$/;
const RECOMMENDED_CONTEXT_LENGTH = 25_000;

export function buildLocalAgentLaunch(
  agent: LocalAgent,
  modelId: string,
  endpoint: string,
): LocalAgentLaunch | null {
  if (!SAFE_MODEL_ID.test(modelId)) {
    return null;
  }

  if (agent.kind === "claude") {
    return {
      title: agent.label,
      startupCommand: `claude --model ${modelId}`,
      localEndpoint: endpoint,
    };
  }
  return { title: agent.label, startupCommand: `codex --oss -m ${modelId}`, localEndpoint: null };
}

export function describeModel(model: LocalModel): string {
  return model.isLoaded ? `${model.id} (loaded)` : model.id;
}

export function contextWarning(model: LocalModel): string | null {
  const contextLength = model.loadedContextLength;
  if (contextLength === null || contextLength >= RECOMMENDED_CONTEXT_LENGTH) {
    return null;
  }
  return `This model is loaded with a context of ${contextLength} tokens. Agents work poorly below about ${RECOMMENDED_CONTEXT_LENGTH}; reload it in LM Studio with a larger context.`;
}

export function pickInitialModelId(
  models: LocalModel[],
  rememberedModelId: string | null,
): string | null {
  const remembered = models.find((model) => model.id === rememberedModelId);
  const loaded = models.find((model) => model.isLoaded);
  return (remembered ?? loaded ?? models[0])?.id ?? null;
}
