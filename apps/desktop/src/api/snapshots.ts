import type { Snapshot } from "@/types";
import { callBackend } from "./call-backend";

export function createSnapshot(): Promise<void> {
  return callBackend("snapshot_create");
}

export function listSnapshots(): Promise<Snapshot[]> {
  return callBackend<Snapshot[]>("snapshot_list");
}

export function restoreSnapshot(id: string): Promise<void> {
  return callBackend("snapshot_restore", { id });
}
