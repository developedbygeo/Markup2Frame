export const APP_NOT_RUNNING =
  "Markup2Frame is not running. Start Markup2Frame first, then try again.";

export const TOKEN_REJECTED =
  "Markup2Frame rejected the bridge token. Restart the agent so it reads the current token.";

export class BridgeError extends Error {
  override name = "BridgeError";
}
