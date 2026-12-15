import { describe, expect, it } from "vitest";
import { fakeHttp, jsonResponse, statusResponse } from "../testing/fake-http.ts";
import type { Connection } from "../types/index.ts";
import { fetchAssetBytes, fetchLatestTree, reportBuild } from "./bridge-client.ts";

const CONNECTION: Connection = { port: 48124, token: "secret-token", autoPull: false };
const DIGEST = "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824";

describe("fetchLatestTree", () => {
  it("asks the app on the chosen port with the token", async () => {
    const http = fakeHttp(() => jsonResponse({ version: "0.1.0" }, '"abc"'));

    const latest = await fetchLatestTree(CONNECTION, null, http.fetch);

    expect(latest).toEqual({ kind: "tree", etag: '"abc"', json: { version: "0.1.0" } });
    expect(http.requests).toEqual([
      {
        url: "http://localhost:48124/trees/latest",
        method: "GET",
        headers: { Authorization: "Bearer secret-token" },
        body: null,
      },
    ]);
  });

  it("sends the etag it already built so the app can answer unchanged", async () => {
    const http = fakeHttp(() => statusResponse(304));

    const latest = await fetchLatestTree(CONNECTION, '"abc"', http.fetch);

    expect(latest).toEqual({ kind: "unchanged" });
    expect(http.requests[0]?.headers["If-None-Match"]).toBe('"abc"');
  });

  it.each([
    [401, "rejected"],
    [404, "nothingSent"],
    [500, "unreachable"],
  ])("reads status %d as %s", async (status, kind) => {
    const http = fakeHttp(() => statusResponse(status));

    expect(await fetchLatestTree(CONNECTION, null, http.fetch)).toEqual({ kind });
  });

  it("reports the app as unreachable when the request fails", async () => {
    const http = fakeHttp(() => new TypeError("Failed to fetch"));

    expect(await fetchLatestTree(CONNECTION, null, http.fetch)).toEqual({ kind: "unreachable" });
  });
});

describe("fetchAssetBytes", () => {
  it("downloads an image by its digest", async () => {
    const http = fakeHttp(() => new Response(new Uint8Array([1, 2, 3])));

    const bytes = await fetchAssetBytes(CONNECTION, `sha256:${DIGEST}`, http.fetch);

    expect(Array.from(bytes ?? [])).toEqual([1, 2, 3]);
    expect(http.requests[0]?.url).toBe(`http://localhost:48124/assets/${DIGEST}`);
    expect(http.requests[0]?.headers.Authorization).toBe("Bearer secret-token");
  });

  it.each(["pending:1", "sha256:../../secret", `sha256:${DIGEST}/../x`, ""])(
    "never requests %j, which is not an image digest",
    async (assetId) => {
      const http = fakeHttp(() => statusResponse(200));

      expect(await fetchAssetBytes(CONNECTION, assetId, http.fetch)).toBeNull();
      expect(http.requests).toEqual([]);
    },
  );

  it("returns nothing when the app does not have the image", async () => {
    const http = fakeHttp(() => statusResponse(404));

    expect(await fetchAssetBytes(CONNECTION, `sha256:${DIGEST}`, http.fetch)).toBeNull();
  });
});

describe("reportBuild", () => {
  it("tells the app how many layers were built and which warnings came up", async () => {
    const http = fakeHttp(() => statusResponse(204));
    const report = {
      nodeCount: 42,
      componentCount: 0,
      variableCount: 0,
      warnings: [{ code: "FONT_FALLBACK", message: "Inter was used.", nodeId: null }],
    };

    await reportBuild(CONNECTION, '"abc"', report, http.fetch);

    expect(http.requests[0]).toMatchObject({ url: "http://localhost:48124/ack", method: "POST" });
    expect(JSON.parse(http.requests[0]?.body ?? "")).toEqual({
      treeEtag: '"abc"',
      nodeCount: 42,
      warnings: ["FONT_FALLBACK"],
      error: null,
    });
  });

  it("tells the app when the build failed", async () => {
    const http = fakeHttp(() => statusResponse(204));

    await reportBuild(CONNECTION, '"abc"', { error: "A font is missing." }, http.fetch);

    expect(JSON.parse(http.requests[0]?.body ?? "")).toMatchObject({
      nodeCount: 0,
      error: "A font is missing.",
    });
  });

  it("does not fail the build when the report cannot be delivered", async () => {
    const http = fakeHttp(() => new TypeError("Failed to fetch"));

    await expect(
      reportBuild(CONNECTION, '"abc"', { error: "x" }, http.fetch),
    ).resolves.toBeUndefined();
  });
});
