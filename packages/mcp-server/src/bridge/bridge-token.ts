import { execFile } from "node:child_process";
import { BridgeError } from "./bridge-error.ts";

export const TOKEN_VARIABLE = "M2F_BRIDGE_TOKEN";
export const APP_PATH_VARIABLE = "MARKUP2FRAME_APP";

const PRINT_TOKEN_FLAG = "--print-bridge-token";
const HELPER_TIMEOUT = 10_000;

export type RunApp = (appPath: string, flag: string) => Promise<string>;

type Environment = Record<string, string | undefined>;

export async function readBridgeToken(
  environment: Environment,
  runApp: RunApp = printedByApp,
): Promise<string> {
  const given = environment[TOKEN_VARIABLE]?.trim() ?? "";
  if (given !== "") {
    return given;
  }

  const appPath = environment[APP_PATH_VARIABLE]?.trim() ?? "";
  if (appPath === "") {
    throw new BridgeError(
      `The bridge token is not available. Launch the agent from Markup2Frame's terminal, or set ${APP_PATH_VARIABLE} to the Markup2Frame program so the token can be read from the keychain.`,
    );
  }
  const printed = (await runApp(appPath, PRINT_TOKEN_FLAG)).trim();
  if (printed === "") {
    throw new BridgeError(`"${appPath}" did not print a bridge token.`);
  }
  return printed;
}

function printedByApp(appPath: string, flag: string): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(appPath, [flag], { timeout: HELPER_TIMEOUT, windowsHide: true }, (failure, output) => {
      if (failure === null) {
        resolve(output);
      } else {
        reject(
          new BridgeError(
            `"${appPath}" could not be run to read the bridge token from the keychain.`,
          ),
        );
      }
    });
  });
}
