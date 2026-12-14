import { extract } from "./extract.ts";
import type { ExtractionOptions, ExtractionResult } from "./types/index.ts";

declare global {
  interface Window {
    __M2F_EXTRACT__?: (options?: Partial<ExtractionOptions>) => Promise<ExtractionResult>;
  }
}

window.__M2F_EXTRACT__ = extract;

export type { ExtractionOptions, ExtractionResult };
