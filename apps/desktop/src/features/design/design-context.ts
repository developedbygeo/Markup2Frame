import { createContext } from "react";
import type { DesignContextValue } from "@/types";

export const DesignContext = createContext<DesignContextValue | null>(null);
