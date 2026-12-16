import type { FigmaFrameLink } from "./types/index.ts";

const FIGMA_API = "https://api.figma.com";
const REQUEST_TIMEOUT = 60_000;
const FORBIDDEN = 403;
const NOT_FOUND = 404;

type Fetch = typeof fetch;

interface ImagesReply {
  err?: string | null;
  images?: Record<string, string | null>;
}

export function figmaImagesUrl(link: FigmaFrameLink): string {
  const query = new URLSearchParams({ ids: link.nodeId, format: "png", scale: "1" });
  return `${FIGMA_API}/v1/images/${link.fileKey}?${query.toString()}`;
}

export async function fetchFigmaImage(
  link: FigmaFrameLink,
  token: string,
  fetchFrom: Fetch = fetch,
): Promise<Uint8Array> {
  const reply = await fetchFrom(figmaImagesUrl(link), {
    headers: { "X-Figma-Token": token },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT),
  });
  if (reply.status === FORBIDDEN) {
    throw new Error(
      "Figma refused the token. Check that FIGMA_TOKEN is valid and can read the file.",
    );
  }
  if (reply.status === NOT_FOUND) {
    throw new Error(`Figma has no file with the key ${link.fileKey}, or the token cannot see it.`);
  }
  if (!reply.ok) {
    throw new Error(`Figma answered with status ${reply.status}.`);
  }

  const { err, images } = (await reply.json()) as ImagesReply;
  const imageUrl = images?.[link.nodeId];
  if (typeof imageUrl !== "string") {
    throw new Error(
      `Figma could not render the frame ${link.nodeId}${err ? `: ${err}` : ""}. Check that the link points to the built frame.`,
    );
  }

  const image = await fetchFrom(imageUrl, { signal: AbortSignal.timeout(REQUEST_TIMEOUT) });
  if (!image.ok) {
    throw new Error(`The rendered frame could not be downloaded (status ${image.status}).`);
  }
  return new Uint8Array(await image.arrayBuffer());
}
