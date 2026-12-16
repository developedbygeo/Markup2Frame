import { describe, expect, it } from "vitest";
import type { Fetch } from "../types/index.ts";
import { APP_NOT_RUNNING, TOKEN_REJECTED } from "./bridge-error.ts";
import { BRIDGE_PORTS, findBridge } from "./find-bridge.ts";

type PortBehaviour = "bridge" | "rejects-token" | "other-server" | "closed";

function portsThatAre(behaviours: Record<number, PortBehaviour>) {
  const askedUrls: string[] = [];
  const fetchFrom: Fetch = (input) => {
    const url = input instanceof Request ? input.url : String(input);
    askedUrls.push(url);
    const behaviour = behaviours[Number(new URL(url).port)] ?? "closed";

    if (behaviour === "closed") {
      return Promise.reject(new TypeError("fetch failed"));
    }
    const status = { bridge: 200, "rejects-token": 401, "other-server": 404 }[behaviour];
    return Promise.resolve(new Response("{}", { status }));
  };
  return { askedUrls, fetchFrom };
}

describe("findBridge", () => {
  it("finds the app on its first port", async () => {
    const ports = portsThatAre({ 48123: "bridge" });

    const address = await findBridge("token", ports.fetchFrom);

    expect(address).toEqual({ origin: "http://localhost:48123", token: "token" });
    expect(ports.askedUrls).toEqual(["http://localhost:48123/health"]);
  });

  it("moves on past ports that are closed or belong to another program", async () => {
    const ports = portsThatAre({ 48123: "closed", 48124: "other-server", 48125: "bridge" });

    const address = await findBridge("token", ports.fetchFrom);

    expect(address.origin).toBe("http://localhost:48125");
  });

  it("asks the user to start the app when no port answers", async () => {
    const ports = portsThatAre({});

    await expect(findBridge("token", ports.fetchFrom)).rejects.toThrow(APP_NOT_RUNNING);
    expect(ports.askedUrls).toHaveLength(BRIDGE_PORTS.length);
  });

  it("says the token was rejected when the app is running but refuses it", async () => {
    const ports = portsThatAre({ 48123: "rejects-token" });

    await expect(findBridge("old-token", ports.fetchFrom)).rejects.toThrow(TOKEN_REJECTED);
  });
});
