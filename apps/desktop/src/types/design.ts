import type { InspectedNode } from "@markup2frame/inspect-overlay/types";
import type { DesignTree } from "@markup2frame/schema/types";

export interface DesignWarning {
  code: string;
  explanation: string | null;
  message: string;
  nodeId: string | null;
  nodeName: string | null;
}

export interface DesignSummary {
  nodeCount: number;
  warnings: DesignWarning[];
}

export interface Published {
  etag: string;
  port: number;
}

export interface PluginAck {
  treeEtag: string | null;
  nodeCount: number;
  warnings: string[];
  error: string | null;
}

export interface BridgeStatus {
  port: number | null;
  lastSeenAt: number | null;
  lastAck: PluginAck | null;
}

export interface BridgeConnection {
  status: BridgeStatus | null;
  checkedAt: number;
}

export interface DesignContextValue {
  tree: DesignTree | null;
  matchesThePage: boolean;
  summary: DesignSummary | null;
  published: Published | null;
  isSending: boolean;
  errorMessage: string | null;
  sendToFigma: () => Promise<void>;
  applyLayerNames: (names: Record<string, string>) => Promise<void>;
  dismissError: () => void;
}

export interface InspectedViewport {
  viewportWidth: number;
  nodes: InspectedNode[];
}

export interface FocusRequest {
  nodeId: string;
  requestNumber: number;
}

export interface InspectContextValue {
  viewports: InspectedViewport[];
  canInspect: boolean;
  isInspecting: boolean;
  focusRequest: FocusRequest | null;
  toggleInspecting: () => void;
  showNodeInPreview: (nodeId: string) => void;
}
