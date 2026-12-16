import type { FigmaFrameLink } from "./types/index.ts";

const FIGMA_HOSTS = ["figma.com", "www.figma.com"];
const FILE_PATH = /^\/(?:design|file)\/([A-Za-z0-9]+)(?:\/|$)/;
const NODE_ID = /^\d+[-:]\d+$/;

export function parseFigmaLink(link: string): FigmaFrameLink | null {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }

  const fileKey = FILE_PATH.exec(url.pathname)?.[1];
  const nodeId = url.searchParams.get("node-id");
  const isFigma = url.protocol === "https:" && FIGMA_HOSTS.includes(url.hostname);
  if (!isFigma || fileKey === undefined || nodeId === null || !NODE_ID.test(nodeId)) {
    return null;
  }
  return { fileKey, nodeId: nodeId.replace("-", ":") };
}
