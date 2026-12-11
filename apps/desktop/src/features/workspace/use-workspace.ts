import { use } from "react";
import type { WorkspaceContextValue } from "@/types";
import { WorkspaceContext } from "./workspace-context";

export function useWorkspace(): WorkspaceContextValue {
  const context = use(WorkspaceContext);
  if (context === null) {
    throw new Error("useWorkspace must be used inside a WorkspaceProvider");
  }
  return context;
}
