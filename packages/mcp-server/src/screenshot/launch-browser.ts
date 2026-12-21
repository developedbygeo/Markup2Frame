import type { Browser, LaunchOptions } from "playwright-core";
import { BridgeError } from "../bridge/bridge-error.ts";

const BROWSERS_TO_TRY: LaunchOptions[] = [{}, { channel: "chrome" }, { channel: "msedge" }];

export const NO_BROWSER =
  "No browser was found for screenshots. Install Google Chrome or Microsoft Edge, then try again.";

export type Launch = (options: LaunchOptions) => Promise<Browser>;

export async function launchFirstAvailableBrowser(launch: Launch): Promise<Browser> {
  for (const options of BROWSERS_TO_TRY) {
    try {
      return await launch(options);
    } catch {
      continue;
    }
  }
  throw new BridgeError(NO_BROWSER);
}
