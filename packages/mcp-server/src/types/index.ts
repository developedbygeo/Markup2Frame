import type { DesignTree, Warning } from "@markup2frame/schema/types";

export interface WorkspaceSummary {
  id: string;
  name: string;
}

export interface TreeStats {
  rootCount: number;
  nodeCount: number;
  warningCount: number;
}

export interface ExtractedTree {
  treeId: string;
  stats: TreeStats;
  warnings: Warning[];
}

export interface ExtractionRequest {
  workspaceId: string;
  widths: number[];
  smartLayout: boolean;
}

export interface NewWorkspace {
  name: string;
  html: string;
}

export interface ConversionInput {
  workspaceId?: string | undefined;
  html?: string | undefined;
  name?: string | undefined;
}

export interface WorkspaceToConvert {
  workspaceId: string;
  created: WorkspaceSummary | null;
}

export interface PluginAck {
  treeEtag: string | null;
  nodeCount: number;
  warnings: string[];
  error: string | null;
}

export interface PublishedTree {
  etag: string;
  ack: PluginAck;
}

export interface WorkspacePage {
  url: string;
  filesUrlPrefix: string;
  bridgeOrigin: string;
  token: string;
}

export interface Bridge {
  listWorkspaces: () => Promise<WorkspaceSummary[]>;
  createWorkspace: (workspace: NewWorkspace) => Promise<WorkspaceSummary>;
  extract: (request: ExtractionRequest) => Promise<ExtractedTree>;
  readTree: (treeId: string) => Promise<DesignTree>;
  publish: (treeId: string) => Promise<PublishedTree>;
  workspacePage: (workspaceId: string) => WorkspacePage;
}

export interface BridgeAddress {
  origin: string;
  token: string;
}

export type Fetch = typeof fetch;

export type TakeScreenshot = (page: WorkspacePage, viewportWidth: number) => Promise<Screenshot>;

export interface Screenshot {
  png: Uint8Array;
  shownHeight: number;
  pageHeight: number;
}

export interface ServerDependencies {
  connect: () => Promise<Bridge>;
  takeScreenshot: TakeScreenshot;
}

export interface InspectionRequest {
  nodeId: string | null;
  depth: number;
}
