import type { Asset, DesignTree } from "@markup2frame/schema/types";
import { describe, expect, it } from "vitest";
import { fakeHttp, jsonResponse, statusResponse } from "../testing/fake-http.ts";
import { rect, treeWith } from "../testing/tree-builders.ts";
import type { Connection } from "../types/index.ts";
import { preparePastedDesign, pullDesign } from "./prepare-design.ts";

const CONNECTION: Connection = { port: 48123, token: "secret-token", autoPull: false };
const DIGEST = "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824";
const ASSET_ID = `sha256:${DIGEST}`;

function treeWithAsset(asset: Partial<Asset> = {}): DesignTree {
  const image = rect({ fills: [{ type: "IMAGE", assetId: ASSET_ID, scaleMode: "FILL" }] });
  return {
    ...treeWith([image]),
    assets: { [ASSET_ID]: { mime: "image/png", width: 4, height: 2, ...asset } },
  };
}

function appServing(tree: DesignTree, imageStatus = 200) {
  return fakeHttp((request) => {
    if (request.url.endsWith("/trees/latest")) {
      return jsonResponse(tree, '"abc"');
    }
    return imageStatus === 200
      ? new Response(new Uint8Array([9, 8, 7]))
      : statusResponse(imageStatus);
  });
}

describe("pullDesign", () => {
  it("returns the design with its etag and the images it downloaded", async () => {
    const http = appServing(treeWithAsset());

    const outcome = await pullDesign(CONNECTION, null, http.fetch);

    expect(outcome).toMatchObject({ kind: "ready", design: { etag: '"abc"' } });
    expect(outcome.kind === "ready" && outcome.design.images).toEqual([
      { assetId: ASSET_ID, bytes: new Uint8Array([9, 8, 7]) },
    ]);
    expect(http.requests.map((request) => request.url)).toEqual([
      "http://localhost:48123/trees/latest",
      `http://localhost:48123/assets/${DIGEST}`,
    ]);
  });

  it("builds without an image the app could not serve", async () => {
    const outcome = await pullDesign(CONNECTION, null, appServing(treeWithAsset(), 404).fetch);

    expect(outcome.kind === "ready" && outcome.design.images).toEqual([]);
  });

  it("downloads from the app on the chosen port, whatever address the design names", async () => {
    const tree = treeWithAsset({ url: "https://evil.test/steal" });
    const http = appServing(tree);

    await pullDesign(CONNECTION, null, http.fetch);

    expect(
      http.requests.every((request) => request.url.startsWith("http://localhost:48123/")),
    ).toBe(true);
  });

  it("passes on why there is nothing to build", async () => {
    const http = fakeHttp(() => statusResponse(401));

    expect(await pullDesign(CONNECTION, null, http.fetch)).toEqual({ kind: "rejected" });
  });

  it("explains what is wrong with a design it cannot read", async () => {
    const http = fakeHttp(() => jsonResponse({ version: "9.0.0" }, '"abc"'));

    const outcome = await pullDesign(CONNECTION, null, http.fetch);

    expect(outcome).toMatchObject({ kind: "invalid" });
    expect(outcome.kind === "invalid" && outcome.errors[0]).toMatch(/version 9\.0\.0/);
  });
});

describe("preparePastedDesign", () => {
  it("rejects text that is not JSON", async () => {
    const outcome = await preparePastedDesign(
      "not json",
      null,
      fakeHttp(() => statusResponse(200)).fetch,
    );

    expect(outcome).toEqual({
      kind: "invalid",
      errors: ["This is not valid JSON. Paste the whole Design Tree."],
    });
  });

  it("uses images that are included in the pasted design", async () => {
    const http = fakeHttp(() => statusResponse(200));
    const pasted = JSON.stringify(treeWithAsset({ data: btoa("png") }));

    const outcome = await preparePastedDesign(pasted, null, http.fetch);

    expect(outcome.kind === "ready" && outcome.design).toMatchObject({
      etag: null,
      images: [{ assetId: ASSET_ID, bytes: new Uint8Array([112, 110, 103]) }],
    });
    expect(http.requests).toEqual([]);
  });

  it("leaves out an image it has no way to get", async () => {
    const http = fakeHttp(() => statusResponse(200));

    const outcome = await preparePastedDesign(JSON.stringify(treeWithAsset()), null, http.fetch);

    expect(outcome.kind === "ready" && outcome.design.images).toEqual([]);
    expect(http.requests).toEqual([]);
  });

  it("downloads missing images from the app when it is connected", async () => {
    const http = fakeHttp(() => new Response(new Uint8Array([5])));

    const outcome = await preparePastedDesign(
      JSON.stringify(treeWithAsset()),
      CONNECTION,
      http.fetch,
    );

    expect(outcome.kind === "ready" && outcome.design.images).toHaveLength(1);
  });
});
