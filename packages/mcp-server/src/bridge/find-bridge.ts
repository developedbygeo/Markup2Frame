import type { BridgeAddress, Fetch } from "../types/index.ts";
import { APP_NOT_RUNNING, BridgeError, TOKEN_REJECTED } from "./bridge-error.ts";

export const BRIDGE_PORTS = [48123, 48124, 48125, 48126];

const HEALTH_CHECK_TIMEOUT = 2000;
const UNAUTHORIZED = 401;

type PortAnswer = "bridge" | "token-rejected" | "something-else";

export async function findBridge(token: string, fetchFrom: Fetch = fetch): Promise<BridgeAddress> {
  let rejectedTheToken = false;

  for (const port of BRIDGE_PORTS) {
    const origin = `http://localhost:${port}`;
    const answer = await askPort(origin, token, fetchFrom);
    if (answer === "bridge") {
      return { origin, token };
    }
    rejectedTheToken ||= answer === "token-rejected";
  }
  throw new BridgeError(rejectedTheToken ? TOKEN_REJECTED : APP_NOT_RUNNING);
}

async function askPort(origin: string, token: string, fetchFrom: Fetch): Promise<PortAnswer> {
  try {
    const reply = await fetchFrom(`${origin}/health`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(HEALTH_CHECK_TIMEOUT),
    });
    if (reply.status === UNAUTHORIZED) {
      return "token-rejected";
    }
    return reply.ok ? "bridge" : "something-else";
  } catch {
    return "something-else";
  }
}
