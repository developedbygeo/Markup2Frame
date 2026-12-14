import { describe, expect, it } from "vitest";
import type { Settings } from "@/types";
import {
  chosenFolderOrDefault,
  DEFAULT_SETTINGS,
  isLoopbackAddress,
  loadSettings,
  parseSettings,
  settingsSchema,
  storeSettings,
} from "./settings";

function settings(overrides: Partial<Settings> = {}): Settings {
  return { ...DEFAULT_SETTINGS, ...overrides };
}

function firstErrorOf(candidate: Settings): string | undefined {
  const result = settingsSchema.safeParse(candidate);
  return result.success ? undefined : result.error.issues[0]?.message;
}

function memoryStorage(): Pick<Storage, "getItem" | "setItem"> {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

describe("settingsSchema", () => {
  it("accepts the defaults", () => {
    expect(firstErrorOf(DEFAULT_SETTINGS)).toBeUndefined();
  });

  it("rejects a list without a viewport width", () => {
    expect(firstErrorOf(settings({ viewportWidths: [] }))).toBeDefined();
  });

  it("rejects a model server that is not on this computer", () => {
    expect(firstErrorOf(settings({ localEndpoint: "http://example.com:1234" }))).toMatch(
      /on this computer/,
    );
  });

  it("trims the folder and the address", () => {
    const result = settingsSchema.safeParse(
      settings({ workspacesFolder: "  C:\\designs ", localEndpoint: " http://127.0.0.1:1234 " }),
    );

    expect(result.data).toMatchObject({
      workspacesFolder: "C:\\designs",
      localEndpoint: "http://127.0.0.1:1234",
    });
  });
});

describe("isLoopbackAddress", () => {
  it.each(["http://localhost:1234", "http://127.0.0.1:8080/", "http://localhost"])(
    "accepts %s",
    (address) => {
      expect(isLoopbackAddress(address)).toBe(true);
    },
  );

  it.each([
    "https://localhost:1234",
    "http://example.com",
    "http://localhost.evil.test:1234",
    "http://user:secret@localhost:1234",
    "http://localhost:1234/v1",
    "http://localhost:1234/?next=elsewhere",
    "localhost:1234",
    "",
  ])("rejects %j", (address) => {
    expect(isLoopbackAddress(address)).toBe(false);
  });
});

describe("parseSettings", () => {
  it("uses the defaults when nothing was saved", () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it("fills in settings that an older version did not save", () => {
    const savedByOlderVersion = JSON.stringify({ localModelId: "qwen" });

    expect(parseSettings(savedByOlderVersion)).toEqual(settings({ localModelId: "qwen" }));
  });

  it("leaves smart layout off until it is switched on", () => {
    expect(DEFAULT_SETTINGS.smartLayout).toBe(false);
    expect(parseSettings(JSON.stringify({ smartLayout: true }))).toEqual(
      settings({ smartLayout: true }),
    );
  });

  it("keeps the single width an older version saved", () => {
    const savedByOlderVersion = JSON.stringify({ viewportWidth: 1280 });

    expect(parseSettings(savedByOlderVersion)).toEqual(settings({ viewportWidths: [1280] }));
  });

  it("prefers the list of widths over the single width of an older version", () => {
    const saved = JSON.stringify({ viewportWidth: 1280, viewportWidths: [390] });

    expect(parseSettings(saved)).toEqual(settings({ viewportWidths: [390] }));
  });

  it.each([
    "not json",
    "[]",
    '{"viewportWidths":["wide"]}',
    '{"localEndpoint":"http://evil.test"}',
  ])("falls back to the defaults for %j", (saved) => {
    expect(parseSettings(saved)).toEqual(DEFAULT_SETTINGS);
  });
});

describe("storing and loading", () => {
  it("gets back the settings that were stored", () => {
    const storage = memoryStorage();
    const chosen = settings({ viewportWidths: [390], workspacesFolder: "D:\\work" });

    storeSettings(storage, chosen);

    expect(loadSettings(storage)).toEqual(chosen);
  });
});

describe("chosenFolderOrDefault", () => {
  it("asks for the default folder when none was chosen", () => {
    expect(chosenFolderOrDefault(DEFAULT_SETTINGS)).toBeUndefined();
  });

  it("passes on the chosen folder", () => {
    expect(chosenFolderOrDefault(settings({ workspacesFolder: "D:\\work" }))).toBe("D:\\work");
  });
});
