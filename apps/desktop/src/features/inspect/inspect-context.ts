import { createContext } from "react";
import type { InspectContextValue } from "@/types";

export const InspectContext = createContext<InspectContextValue | null>(null);
