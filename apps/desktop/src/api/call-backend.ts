import type { InvokeArgs } from "@tauri-apps/api/core";
import { invoke } from "@tauri-apps/api/core";
import { toBackendError } from "./backend-error";

export async function callBackend<Result>(command: string, args?: InvokeArgs): Promise<Result> {
  try {
    return await invoke<Result>(command, args);
  } catch (thrown) {
    throw toBackendError(thrown);
  }
}
