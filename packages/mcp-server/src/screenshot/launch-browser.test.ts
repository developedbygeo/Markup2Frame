import type { Browser, LaunchOptions } from "playwright-core";
import { describe, expect, it } from "vitest";
import { launchFirstAvailableBrowser, NO_BROWSER } from "./launch-browser.ts";

const BROWSER = {} as Browser;

function launcherWith(installedChannels: (string | undefined)[]) {
  const attempts: (string | undefined)[] = [];
  const launch = (options: LaunchOptions): Promise<Browser> => {
    attempts.push(options.channel);
    return installedChannels.includes(options.channel)
      ? Promise.resolve(BROWSER)
      : Promise.reject(new Error("not installed"));
  };
  return { attempts, launch };
}

describe("launching a browser for screenshots", () => {
  it("uses the downloaded Chromium when there is one", async () => {
    const { attempts, launch } = launcherWith([undefined, "chrome"]);

    await expect(launchFirstAvailableBrowser(launch)).resolves.toBe(BROWSER);
    expect(attempts).toEqual([undefined]);
  });

  it("falls back to Chrome, then Edge, when they are installed", async () => {
    const { attempts, launch } = launcherWith(["msedge"]);

    await expect(launchFirstAvailableBrowser(launch)).resolves.toBe(BROWSER);
    expect(attempts).toEqual([undefined, "chrome", "msedge"]);
  });

  it("says which browsers to install when none is found", async () => {
    const { launch } = launcherWith([]);

    await expect(launchFirstAvailableBrowser(launch)).rejects.toThrow(NO_BROWSER);
  });
});
