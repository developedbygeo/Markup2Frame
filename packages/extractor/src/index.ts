import { extract } from "./extract.ts";
import type { ExtractionResult } from "./types/index.ts";

declare global {
  interface Window {
    __M2F_EXTRACT__?: () => Promise<ExtractionResult>;
  }
}

window.__M2F_EXTRACT__ = extract;

export type { ExtractionResult };
