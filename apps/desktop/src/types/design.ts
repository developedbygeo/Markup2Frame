export interface DesignWarning {
  code: string;
  explanation: string | null;
  message: string;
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
  summary: DesignSummary | null;
  published: Published | null;
  isSending: boolean;
  errorMessage: string | null;
  sendToFigma: () => Promise<void>;
  dismissError: () => void;
}
