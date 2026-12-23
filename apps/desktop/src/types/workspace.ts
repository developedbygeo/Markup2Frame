export interface WorkspaceInfo {
  name: string;
  path: string;
}

export interface WorkspaceChanged {
  paths: string[];
}

export interface WorkspaceContextValue {
  workspace: WorkspaceInfo | null;
  recentWorkspaces: WorkspaceInfo[];
  errorMessage: string | null;
  isBusy: boolean;
  createWorkspace: (name: string, html?: string) => Promise<void>;
  openWorkspace: (path: string) => Promise<void>;
  importWorkspace: (archive: string) => Promise<void>;
  dismissError: () => void;
}

export interface ElementSize {
  width: number;
  height: number;
}
