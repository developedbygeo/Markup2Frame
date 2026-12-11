import { describe, expect, it } from "vitest";
import { loadRememberedModelId, rememberModelId } from "./remembered-model";

function memoryStorage(): Pick<Storage, "getItem" | "setItem"> {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

describe("remembered model", () => {
  it("remembers nothing for a workspace that never chose a model", () => {
    expect(loadRememberedModelId(memoryStorage(), "C:/designs/landing")).toBeNull();
  });

  it("remembers the model per workspace", () => {
    const storage = memoryStorage();

    rememberModelId(storage, "C:/designs/landing", "google/gemma-4-e4b");
    rememberModelId(storage, "C:/designs/pricing", "openai/gpt-oss-20b");

    expect(loadRememberedModelId(storage, "C:/designs/landing")).toBe("google/gemma-4-e4b");
    expect(loadRememberedModelId(storage, "C:/designs/pricing")).toBe("openai/gpt-oss-20b");
  });
});
