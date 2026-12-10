import type { z } from "zod";
import type { fontRefSchema, textRunSchema } from "../schemas/text.ts";

export type TextRun = z.infer<typeof textRunSchema>;
export type FontRef = z.infer<typeof fontRefSchema>;

export interface RunCoverageProblem {
  runIndex?: number;
  message: string;
}
