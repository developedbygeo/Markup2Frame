import type { DesignTree } from "@markup2frame/schema/types";
import type { UnlistenFn } from "@tauri-apps/api/event";
import { listen } from "@tauri-apps/api/event";
import type { BridgeStatus, PluginAck, Published } from "@/types";
import { callBackend } from "./call-backend";

const ACK_EVENT = "bridge://ack";

export function extractDesign(widths: number[], smartLayout: boolean): Promise<DesignTree> {
  return callBackend<DesignTree>("extract", { widths, smartLayout });
}

export function publishDesign(): Promise<Published> {
  return callBackend<Published>("publish");
}

export function getBridgeStatus(): Promise<BridgeStatus> {
  return callBackend<BridgeStatus>("bridge_status");
}

export function onPluginAck(handleAck: (ack: PluginAck) => void): Promise<UnlistenFn> {
  return listen<PluginAck>(ACK_EVENT, (event) => {
    handleAck(event.payload);
  });
}
