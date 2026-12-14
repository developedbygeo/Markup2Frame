import { use } from "react";
import type { InspectContextValue } from "@/types";
import { InspectContext } from "./inspect-context";

export function useInspect(): InspectContextValue {
  const context = use(InspectContext);
  if (context === null) {
    throw new Error("useInspect must be used inside an InspectProvider");
  }
  return context;
}
