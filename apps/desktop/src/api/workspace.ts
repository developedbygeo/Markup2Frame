import type { UnlistenFn } from "@tauri-apps/api/event";
import { listen } from "@tauri-apps/api/event";
import { open, save } from "@tauri-apps/plugin-dialog";
import type { WorkspaceChanged, WorkspaceInfo } from "@/types";
import { callBackend } from "./call-backend";

const CHANGED_EVENT = "workspace://changed";
const OPENED_EVENT = "workspace://opened";
const WORKSPACE_ARCHIVES = [{ name: "Markup2Frame workspace", extensions: ["zip"] }];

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

export function exportWorkspace(archive: string): Promise<void> {
  return callBackend("workspace_export", { archive });
}

export function importWorkspace(archive: string, folder?: string): Promise<WorkspaceInfo> {
  return callBackend<WorkspaceInfo>("workspace_import", { archive, folder });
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

export async function chooseArchiveToImport(): Promise<string | null> {
  return open({ multiple: false, title: "Import a workspace", filters: WORKSPACE_ARCHIVES });
}

export async function chooseWhereToExport(workspaceName: string): Promise<string | null> {
  return save({
    title: "Export this workspace",
    defaultPath: `${workspaceName}.zip`,
    filters: WORKSPACE_ARCHIVES,
  });
}

export async function chooseFolder(): Promise<string | null> {
  return open({ directory: true, multiple: false, title: "Open a workspace folder" });
}
