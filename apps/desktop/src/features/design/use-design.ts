import { use } from "react";
import type { DesignContextValue } from "@/types";
import { DesignContext } from "./design-context";

export function useDesign(): DesignContextValue {
  const context = use(DesignContext);
  if (context === null) {
    throw new Error("useDesign must be used inside a DesignProvider");
  }
  return context;
}
