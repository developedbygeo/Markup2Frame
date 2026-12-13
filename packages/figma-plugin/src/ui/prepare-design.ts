import { parseTree } from "@markup2frame/schema";
import type { DesignTree } from "@markup2frame/schema/types";
import type {
  Connection,
  HttpFetch,
  ImageBytes,
  PrepareOutcome,
  PullOutcome,
} from "../types/index.ts";
import { fetchAssetBytes, fetchLatestTree } from "./bridge-client.ts";

export async function pullDesign(
  connection: Connection,
  knownEtag: string | null,
  http: HttpFetch,
): Promise<PullOutcome> {
  const latest = await fetchLatestTree(connection, knownEtag, http);
  if (latest.kind !== "tree") {
    return latest;
  }
  return prepareDesign(latest.json, latest.etag, connection, http);
}

export async function preparePastedDesign(
  pastedJson: string,
  connection: Connection | null,
  http: HttpFetch,
): Promise<PrepareOutcome> {
  let json: unknown;
  try {
    json = JSON.parse(pastedJson);
  } catch {
    return { kind: "invalid", errors: ["This is not valid JSON. Paste the whole Design Tree."] };
  }
  return prepareDesign(json, null, connection, http);
}

async function prepareDesign(
  json: unknown,
  etag: string | null,
  connection: Connection | null,
  http: HttpFetch,
): Promise<PrepareOutcome> {
  const parsed = parseTree(json);
  if (!parsed.ok) {
    return { kind: "invalid", errors: parsed.errors };
  }

  const images = await collectImages(parsed.tree, connection, http);
  return { kind: "ready", design: { tree: parsed.tree, images, etag } };
}

async function collectImages(
  tree: DesignTree,
  connection: Connection | null,
  http: HttpFetch,
): Promise<ImageBytes[]> {
  const loading = Object.entries(tree.assets).map(async ([assetId, asset]) => {
    const bytes =
      asset.data === undefined
        ? await fetchFromApp(assetId, connection, http)
        : decodeBase64(asset.data);
    return bytes === null ? null : { assetId, bytes };
  });

  const loaded = await Promise.all(loading);
  return loaded.filter((image) => image !== null);
}

function fetchFromApp(
  assetId: string,
  connection: Connection | null,
  http: HttpFetch,
): Promise<Uint8Array | null> {
  return connection === null ? Promise.resolve(null) : fetchAssetBytes(connection, assetId, http);
}

function decodeBase64(encoded: string): Uint8Array | null {
  try {
    return Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
  } catch {
    return null;
  }
}
