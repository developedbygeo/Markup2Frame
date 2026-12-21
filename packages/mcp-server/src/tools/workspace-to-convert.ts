import { BridgeError } from "../bridge/bridge-error.ts";
import type { Bridge, ConversionInput, WorkspaceToConvert } from "../types/index.ts";

export const NEEDS_ONE_SOURCE =
  "Give either workspaceId, to convert an open workspace, or html with a name, to create a new one. Not both.";
export const NEEDS_A_NAME =
  'Give a name for the workspace created from this html, such as "Pricing page".';

export async function workspaceToConvert(
  bridge: Bridge,
  { workspaceId, html, name }: ConversionInput,
): Promise<WorkspaceToConvert> {
  if ((workspaceId === undefined) === (html === undefined)) {
    throw new BridgeError(NEEDS_ONE_SOURCE);
  }
  if (workspaceId !== undefined) {
    return { workspaceId, created: null };
  }
  if (html === undefined || name === undefined || name.trim() === "") {
    throw new BridgeError(NEEDS_A_NAME);
  }

  const created = await bridge.createWorkspace({ name, html });
  return { workspaceId: created.id, created };
}
