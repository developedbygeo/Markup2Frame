import type { McpLaunch } from "@/types";
import { callBackend } from "./call-backend";

export function getMcpLaunch(): Promise<McpLaunch> {
  return callBackend<McpLaunch>("mcp_launch_info");
}

export function addMcpToWorkspace(): Promise<void> {
  return callBackend("mcp_add_to_workspace");
}
