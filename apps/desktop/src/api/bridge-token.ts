import type { BridgeToken } from "@/types";
import { callBackend } from "./call-backend";

export function getBridgeToken(): Promise<BridgeToken> {
  return callBackend<BridgeToken>("bridge_token_get");
}

export function regenerateBridgeToken(): Promise<BridgeToken> {
  return callBackend<BridgeToken>("bridge_token_regenerate");
}
