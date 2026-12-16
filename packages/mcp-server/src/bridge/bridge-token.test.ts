import { describe, expect, it } from "vitest";
import type { RunApp } from "./bridge-token.ts";
import { readBridgeToken } from "./bridge-token.ts";

function appThatPrints(output: string) {
  const runs: string[][] = [];
  const runApp: RunApp = (appPath, flag) => {
    runs.push([appPath, flag]);
    return Promise.resolve(output);
  };
  return { runs, runApp };
}

describe("readBridgeToken", () => {
  it("uses the token the app put in the environment", async () => {
    const app = appThatPrints("from-keychain");

    const token = await readBridgeToken({ M2F_BRIDGE_TOKEN: " from-terminal " }, app.runApp);

    expect(token).toBe("from-terminal");
    expect(app.runs).toEqual([]);
  });

  it("asks the app to print the token from the keychain", async () => {
    const app = appThatPrints("from-keychain\r\n");

    const token = await readBridgeToken(
      { MARKUP2FRAME_APP: "C:/Apps/markup2frame.exe" },
      app.runApp,
    );

    expect(token).toBe("from-keychain");
    expect(app.runs).toEqual([["C:/Apps/markup2frame.exe", "--print-bridge-token"]]);
  });

  it("explains how to make the token available when there is no source", async () => {
    await expect(readBridgeToken({}, appThatPrints("").runApp)).rejects.toThrow(
      "set MARKUP2FRAME_APP",
    );
  });

  it("reports an app that prints nothing", async () => {
    const app = appThatPrints("  \n");

    await expect(readBridgeToken({ MARKUP2FRAME_APP: "app" }, app.runApp)).rejects.toThrow(
      "did not print a bridge token",
    );
  });
});
