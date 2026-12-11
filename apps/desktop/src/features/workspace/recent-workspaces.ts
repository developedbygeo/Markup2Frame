import { z } from "zod";
import type { WorkspaceInfo } from "@/types";

const STORAGE_KEY = "m2f.recentWorkspaces";
const MAX_RECENT_WORKSPACES = 8;

const recentWorkspacesSchema = z.array(z.object({ name: z.string(), path: z.string() }));

export function withMostRecent(
  recentWorkspaces: WorkspaceInfo[],
  opened: WorkspaceInfo,
): WorkspaceInfo[] {
  const others = recentWorkspaces.filter((workspace) => workspace.path !== opened.path);
  return [opened, ...others].slice(0, MAX_RECENT_WORKSPACES);
}

export function parseRecentWorkspaces(serialized: string | null): WorkspaceInfo[] {
  if (serialized === null) {
    return [];
  }
  try {
    const parsed = recentWorkspacesSchema.safeParse(JSON.parse(serialized));
    return parsed.success ? parsed.data.slice(0, MAX_RECENT_WORKSPACES) : [];
  } catch {
    return [];
  }
}

export function loadRecentWorkspaces(storage: Pick<Storage, "getItem">): WorkspaceInfo[] {
  return parseRecentWorkspaces(storage.getItem(STORAGE_KEY));
}

export function saveRecentWorkspaces(
  storage: Pick<Storage, "setItem">,
  recentWorkspaces: WorkspaceInfo[],
): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(recentWorkspaces));
}
