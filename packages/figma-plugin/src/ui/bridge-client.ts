import type { BuildReport, Connection, HttpFetch } from "../types/index.ts";

export const BRIDGE_PORTS = [48123, 48124, 48125, 48126];

const ASSET_ID_PREFIX = "sha256:";
const NOT_MODIFIED = 304;
const UNAUTHORIZED = 401;
const NOT_FOUND = 404;

export type LatestTreeResponse =
  | { kind: "tree"; etag: string | null; json: unknown }
  | { kind: "unchanged" }
  | { kind: "nothingSent" }
  | { kind: "rejected" }
  | { kind: "unreachable" };

export async function fetchLatestTree(
  connection: Connection,
  knownEtag: string | null,
  http: HttpFetch,
): Promise<LatestTreeResponse> {
  const headers = authorization(connection);
  if (knownEtag !== null) {
    headers["If-None-Match"] = knownEtag;
  }

  try {
    const response = await http(bridgeUrl(connection, "/trees/latest"), { headers });
    if (response.status === NOT_MODIFIED) {
      return { kind: "unchanged" };
    }
    if (response.status === UNAUTHORIZED) {
      return { kind: "rejected" };
    }
    if (response.status === NOT_FOUND) {
      return { kind: "nothingSent" };
    }
    if (!response.ok) {
      return { kind: "unreachable" };
    }
    const json: unknown = await response.json();
    return { kind: "tree", etag: response.headers.get("ETag"), json };
  } catch {
    return { kind: "unreachable" };
  }
}

export async function fetchAssetBytes(
  connection: Connection,
  assetId: string,
  http: HttpFetch,
): Promise<Uint8Array | null> {
  const digest = assetId.startsWith(ASSET_ID_PREFIX) ? assetId.slice(ASSET_ID_PREFIX.length) : "";
  if (!/^[0-9a-f]{64}$/.test(digest)) {
    return null;
  }

  try {
    const response = await http(bridgeUrl(connection, `/assets/${digest}`), {
      headers: authorization(connection),
    });
    return response.ok ? new Uint8Array(await response.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

export async function reportBuild(
  connection: Connection,
  etag: string,
  outcome: BuildReport | { error: string },
  http: HttpFetch,
): Promise<void> {
  const report =
    "error" in outcome
      ? { treeEtag: etag, nodeCount: 0, warnings: [], error: outcome.error }
      : {
          treeEtag: etag,
          nodeCount: outcome.nodeCount,
          warnings: outcome.warnings.map((warning) => warning.code),
          error: null,
        };

  try {
    await http(bridgeUrl(connection, "/ack"), {
      method: "POST",
      headers: { ...authorization(connection), "Content-Type": "application/json" },
      body: JSON.stringify(report),
    });
  } catch {
    return;
  }
}

function bridgeUrl(connection: Connection, path: string): string {
  return `http://localhost:${connection.port}${path}`;
}

function authorization(connection: Connection): Record<string, string> {
  return { Authorization: `Bearer ${connection.token}` };
}
