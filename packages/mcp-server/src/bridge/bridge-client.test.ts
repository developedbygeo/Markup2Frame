import { describe, expect, it } from "vitest";
import type { Fetch } from "../types/index.ts";
import { createBridgeClient } from "./bridge-client.ts";
import { APP_NOT_RUNNING, TOKEN_REJECTED } from "./bridge-error.ts";

const ADDRESS = { origin: "http://localhost:48123", token: "secret" };

interface SentRequest {
  method: string;
  url: string;
  authorization: string | null;
  body: unknown;
}

function bridgeAnswering(reply: () => Response) {
  const requests: SentRequest[] = [];
  const fetchFrom: Fetch = (input, init) => {
    requests.push({
      method: init?.method ?? "GET",
      url: input instanceof Request ? input.url : String(input),
      authorization: new Headers(init?.headers).get("Authorization"),
      body: typeof init?.body === "string" ? (JSON.parse(init.body) as unknown) : null,
    });
    return Promise.resolve(reply());
  };
  return { requests, client: createBridgeClient(ADDRESS, fetchFrom) };
}

describe("createBridgeClient", () => {
  it("lists the workspaces with the token", async () => {
    const workspaces = [{ id: "ws-1", name: "Landing" }];
    const bridge = bridgeAnswering(() => Response.json(workspaces));

    await expect(bridge.client.listWorkspaces()).resolves.toEqual(workspaces);
    expect(bridge.requests).toEqual([
      {
        method: "GET",
        url: "http://localhost:48123/workspaces",
        authorization: "Bearer secret",
        body: null,
      },
    ]);
  });

  it("asks the app to create a workspace from HTML", async () => {
    const created = { id: "ws-2", name: "Pricing page" };
    const bridge = bridgeAnswering(() => Response.json(created, { status: 201 }));
    const workspace = { name: "Pricing page", html: "<h1>Pricing</h1>" };

    await expect(bridge.client.createWorkspace(workspace)).resolves.toEqual(created);
    expect(bridge.requests[0]).toMatchObject({
      method: "POST",
      url: "http://localhost:48123/workspaces",
      body: workspace,
    });
  });

  it("asks the app to extract a workspace", async () => {
    const bridge = bridgeAnswering(() => Response.json({ treeId: "tree-1" }));
    const request = { workspaceId: "ws-1", widths: [1440, 390], smartLayout: true };

    await bridge.client.extract(request);

    expect(bridge.requests[0]).toMatchObject({
      method: "POST",
      url: "http://localhost:48123/extract",
      body: request,
    });
  });

  it("reads a tree and publishes it by id", async () => {
    const bridge = bridgeAnswering(() => Response.json({}));

    await bridge.client.readTree("tree-1");
    await bridge.client.publish("tree-1");

    expect(bridge.requests.map((request) => [request.method, request.url, request.body])).toEqual([
      ["GET", "http://localhost:48123/trees/tree-1", null],
      ["POST", "http://localhost:48123/publish", { treeId: "tree-1" }],
    ]);
  });

  it("passes on the message the app gives for a failure", async () => {
    const message = 'No open workspace has the id "ws-9".';
    const bridge = bridgeAnswering(() => Response.json({ message }, { status: 404 }));

    await expect(bridge.client.listWorkspaces()).rejects.toThrow(message);
  });

  it("describes a failure that comes without a message", async () => {
    const bridge = bridgeAnswering(() => new Response("oops", { status: 500 }));

    await expect(bridge.client.listWorkspaces()).rejects.toThrow(
      "Markup2Frame answered with status 500.",
    );
  });

  it("says the token was rejected", async () => {
    const bridge = bridgeAnswering(() => new Response("", { status: 401 }));

    await expect(bridge.client.listWorkspaces()).rejects.toThrow(TOKEN_REJECTED);
  });

  it("asks the user to start the app when the connection fails", async () => {
    const client = createBridgeClient(ADDRESS, () => Promise.reject(new TypeError("fetch failed")));

    await expect(client.listWorkspaces()).rejects.toThrow(APP_NOT_RUNNING);
  });

  it("builds the address of a workspace's page from its id", () => {
    const bridge = bridgeAnswering(() => Response.json({}));

    expect(bridge.client.workspacePage("ws-1")).toEqual({
      url: "http://localhost:48123/workspaces/ws-1/files/",
      filesUrlPrefix: "http://localhost:48123/workspaces/ws-1/files/",
      bridgeOrigin: "http://localhost:48123",
      token: "secret",
    });
  });
});
