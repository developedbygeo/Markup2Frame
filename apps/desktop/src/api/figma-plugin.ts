import type { InstalledPlugin } from "@/types";
import { callBackend } from "./call-backend";

export function installFigmaPlugin(): Promise<InstalledPlugin> {
  return callBackend<InstalledPlugin>("figma_plugin_install");
}
