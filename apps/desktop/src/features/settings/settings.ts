import { z } from "zod";
import {
  DEFAULT_VIEWPORT_WIDTHS,
  viewportWidthSchema,
  viewportWidthsSchema,
} from "@/features/viewports/viewport-widths";
import type { Settings } from "@/types";

const STORAGE_KEY = "m2f.settings";
const LOOPBACK_HOSTS = ["localhost", "127.0.0.1"];

export const DEFAULT_SETTINGS: Settings = {
  viewportWidths: DEFAULT_VIEWPORT_WIDTHS,
  smartLayout: false,
  workspacesFolder: "",
  localEndpoint: "http://localhost:1234",
  localModelId: "",
  layerNaming: false,
};

export const settingsSchema = z.object({
  viewportWidths: viewportWidthsSchema,
  smartLayout: z.boolean(),
  workspacesFolder: z.string().trim(),
  localEndpoint: z.string().trim().refine(isLoopbackAddress, {
    error: "Use an address on this computer, such as http://localhost:1234.",
  }),
  localModelId: z.string(),
  layerNaming: z.boolean(),
});

const savedByOlderVersionSchema = z.object({ viewportWidth: viewportWidthSchema });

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
    if (!parsed.success) {
      return DEFAULT_SETTINGS;
    }
    return { ...DEFAULT_SETTINGS, ...widthsSavedByOlderVersion(saved), ...parsed.data };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function widthsSavedByOlderVersion(saved: unknown): Partial<Settings> {
  const parsed = savedByOlderVersionSchema.safeParse(saved);
  return parsed.success ? { viewportWidths: [parsed.data.viewportWidth] } : {};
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
