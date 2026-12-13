import { z } from "zod";
import type { Settings } from "@/types";

const STORAGE_KEY = "m2f.settings";
const MIN_VIEWPORT_WIDTH = 320;
const MAX_VIEWPORT_WIDTH = 3840;
const LOOPBACK_HOSTS = ["localhost", "127.0.0.1"];

export const DEFAULT_SETTINGS: Settings = {
  viewportWidth: 1440,
  workspacesFolder: "",
  localEndpoint: "http://localhost:1234",
  localModelId: "",
};

export const settingsSchema = z.object({
  viewportWidth: z
    .number({ error: "Enter a width in pixels." })
    .int("Use a whole number of pixels.")
    .min(MIN_VIEWPORT_WIDTH, `Use at least ${MIN_VIEWPORT_WIDTH} px.`)
    .max(MAX_VIEWPORT_WIDTH, `Use at most ${MAX_VIEWPORT_WIDTH} px.`),
  workspacesFolder: z.string().trim(),
  localEndpoint: z.string().trim().refine(isLoopbackAddress, {
    error: "Use an address on this computer, such as http://localhost:1234.",
  }),
  localModelId: z.string(),
});

export function isLoopbackAddress(address: string): boolean {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return false;
  }

  const isBareAddress =
    url.username === "" && url.password === "" && url.pathname === "/" && url.search === "";
  return url.protocol === "http:" && LOOPBACK_HOSTS.includes(url.hostname) && isBareAddress;
}

export function parseSettings(serialized: string | null): Settings {
  if (serialized === null) {
    return DEFAULT_SETTINGS;
  }
  try {
    const saved: unknown = JSON.parse(serialized);
    const parsed = settingsSchema.partial().safeParse(saved);
    return parsed.success ? { ...DEFAULT_SETTINGS, ...parsed.data } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function loadSettings(storage: Pick<Storage, "getItem">): Settings {
  return parseSettings(storage.getItem(STORAGE_KEY));
}

export function storeSettings(storage: Pick<Storage, "setItem">, settings: Settings): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function chosenFolderOrDefault(settings: Settings): string | undefined {
  return settings.workspacesFolder === "" ? undefined : settings.workspacesFolder;
}
