import type { DesignTree } from "@markup2frame/schema/types";
import type {
  Bridge,
  BridgeAddress,
  ExtractedTree,
  Fetch,
  PublishedTree,
  WorkspaceSummary,
} from "../types/index.ts";
import { APP_NOT_RUNNING, BridgeError, TOKEN_REJECTED } from "./bridge-error.ts";

const EXTRACTION_TIMEOUT = 120_000;
const PUBLISH_TIMEOUT = 45_000;
const READ_TIMEOUT = 15_000;
const UNAUTHORIZED = 401;

interface Call {
  method: "GET" | "POST";
  path: string;
  body?: unknown;
  timeout: number;
}

export function createBridgeClient(address: BridgeAddress, fetchFrom: Fetch = fetch): Bridge {
  const call = async <Reply>({ method, path, body, timeout }: Call): Promise<Reply> => {
    let reply: Response;
    try {
      reply = await fetchFrom(`${address.origin}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${address.token}`,
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeout),
      });
    } catch {
      throw new BridgeError(APP_NOT_RUNNING);
    }
    if (reply.status === UNAUTHORIZED) {
      throw new BridgeError(TOKEN_REJECTED);
    }
    if (!reply.ok) {
      throw new BridgeError(await failureMessageOf(reply));
    }
    return (await reply.json()) as Reply;
  };

  return {
    listWorkspaces: () =>
      call<WorkspaceSummary[]>({ method: "GET", path: "/workspaces", timeout: READ_TIMEOUT }),
    createWorkspace: (workspace) =>
      call<WorkspaceSummary>({
        method: "POST",
        path: "/workspaces",
        body: workspace,
        timeout: READ_TIMEOUT,
      }),
    extract: (request) =>
      call<ExtractedTree>({
        method: "POST",
        path: "/extract",
        body: request,
        timeout: EXTRACTION_TIMEOUT,
      }),
    readTree: (treeId) =>
      call<DesignTree>({
        method: "GET",
        path: `/trees/${encodeURIComponent(treeId)}`,
        timeout: READ_TIMEOUT,
      }),
    publish: (treeId) =>
      call<PublishedTree>({
        method: "POST",
        path: "/publish",
        body: { treeId },
        timeout: PUBLISH_TIMEOUT,
      }),
    workspacePage: (workspaceId) => {
      const filesUrlPrefix = `${address.origin}/workspaces/${encodeURIComponent(workspaceId)}/files/`;
      return {
        url: filesUrlPrefix,
        filesUrlPrefix,
        bridgeOrigin: address.origin,
        token: address.token,
      };
    },
  };
}

async function failureMessageOf(reply: Response): Promise<string> {
  const fallback = `Markup2Frame answered with status ${reply.status}.`;
  try {
    const body: unknown = await reply.json();
    const hasMessage = typeof body === "object" && body !== null && "message" in body;
    return hasMessage && typeof body.message === "string" ? body.message : fallback;
  } catch {
    return fallback;
  }
}
