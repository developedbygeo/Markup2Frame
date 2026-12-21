import type { UnlistenFn } from "@tauri-apps/api/event";
import { listen } from "@tauri-apps/api/event";
import { open } from "@tauri-apps/plugin-dialog";
import type { WorkspaceChanged, WorkspaceInfo } from "@/types";
import { callBackend } from "./call-backend";

const CHANGED_EVENT = "workspace://changed";
const OPENED_EVENT = "workspace://opened";

export function createWorkspace(
  name: string,
  html?: string,
  folder?: string,
): Promise<WorkspaceInfo> {
  return callBackend<WorkspaceInfo>("workspace_create", { name, html, folder });
}

export function openWorkspace(path: string): Promise<WorkspaceInfo> {
  return callBackend<WorkspaceInfo>("workspace_open", { path });
}

export function readWorkspaceFile(path: string): Promise<string> {
  return callBackend<string>("file_read", { path });
}

export function writeWorkspaceFile(path: string, contents: string): Promise<void> {
  return callBackend("file_write", { path, contents });
}

export function onWorkspaceChanged(
  handleChange: (change: WorkspaceChanged) => void,
): Promise<UnlistenFn> {
  return listen<WorkspaceChanged>(CHANGED_EVENT, (event) => {
    handleChange(event.payload);
  });
}

export function onWorkspaceOpened(
  handleOpened: (workspace: WorkspaceInfo) => void,
): Promise<UnlistenFn> {
  return listen<WorkspaceInfo>(OPENED_EVENT, (event) => {
    handleOpened(event.payload);
  });
}

export async function chooseFolder(): Promise<string | null> {
  return open({ directory: true, multiple: false, title: "Open a workspace folder" });
}
