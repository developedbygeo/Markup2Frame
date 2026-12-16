import { describe, expect, it } from "vitest";
import { fetchFigmaImage, figmaImagesUrl } from "./figma-image.ts";

const LINK = { fileKey: "AbC123xyz", nodeId: "12:345" };
const RENDERED_URL = "https://figma-renders.example/frame.png";

interface SentRequest {
  url: string;
  token: string | null;
}

function fakeFigma(reply: Response, image = new Response(new Uint8Array([1, 2, 3]))) {
  const requests: SentRequest[] = [];
  const fetchFrom: typeof fetch = (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    requests.push({ url, token: new Headers(init?.headers).get("X-Figma-Token") });
    return Promise.resolve(url === RENDERED_URL ? image : reply);
  };
  return { requests, fetchFrom };
}

function imagesReply(images: Record<string, string | null>, err: string | null = null): Response {
  return Response.json({ err, images });
}

describe("figmaImagesUrl", () => {
  it("asks for the frame as a PNG at its real size", () => {
    expect(figmaImagesUrl(LINK)).toBe(
      "https://api.figma.com/v1/images/AbC123xyz?ids=12%3A345&format=png&scale=1",
    );
  });
});

describe("fetchFigmaImage", () => {
  it("downloads the image Figma rendered for the frame", async () => {
    const figma = fakeFigma(imagesReply({ "12:345": RENDERED_URL }));

    const image = await fetchFigmaImage(LINK, "secret", figma.fetchFrom);

    expect([...image]).toEqual([1, 2, 3]);
  });

  it("sends the token to Figma and not to the image host", async () => {
    const figma = fakeFigma(imagesReply({ "12:345": RENDERED_URL }));

    await fetchFigmaImage(LINK, "secret", figma.fetchFrom);

    expect(figma.requests).toEqual([
      { url: figmaImagesUrl(LINK), token: "secret" },
      { url: RENDERED_URL, token: null },
    ]);
  });

  it("explains a refused token", async () => {
    const figma = fakeFigma(new Response(null, { status: 403 }));

    await expect(fetchFigmaImage(LINK, "wrong", figma.fetchFrom)).rejects.toThrow(
      "Figma refused the token",
    );
  });

  it("explains a file that cannot be found", async () => {
    const figma = fakeFigma(new Response(null, { status: 404 }));

    await expect(fetchFigmaImage(LINK, "secret", figma.fetchFrom)).rejects.toThrow("AbC123xyz");
  });

  it("explains a frame Figma could not render", async () => {
    const figma = fakeFigma(imagesReply({ "12:345": null }, "Node not found"));

    await expect(fetchFigmaImage(LINK, "secret", figma.fetchFrom)).rejects.toThrow(
      "could not render the frame 12:345: Node not found",
    );
  });

  it("never puts the token in an error", async () => {
    const figma = fakeFigma(new Response(null, { status: 500 }));

    await expect(fetchFigmaImage(LINK, "secret", figma.fetchFrom)).rejects.toThrow(
      /^Figma answered with status 500\.$/,
    );
  });
});
