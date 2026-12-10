import { z } from "zod";
import { paintSchema } from "./paint.ts";

const fontWeightSchema = z.number().min(1).max(1000);

const fontSchema = z.object({
  family: z.string().min(1),
  style: z.string().min(1),
  weight: fontWeightSchema,
  fallbacks: z.array(z.string()),
});

const lineHeightSchema = z.discriminatedUnion("unit", [
  z.object({ unit: z.literal("AUTO") }),
  z.object({ unit: z.enum(["PIXELS", "PERCENT"]), value: z.number() }),
]);

const letterSpacingSchema = z.object({
  unit: z.enum(["PIXELS", "PERCENT"]),
  value: z.number(),
});

export const textRunSchema = z.object({
  start: z.number().int().min(0),
  end: z.number().int().min(0),
  font: fontSchema,
  size: z.number().positive(),
  lineHeight: lineHeightSchema,
  letterSpacing: letterSpacingSchema,
  fills: z.array(paintSchema),
  decoration: z.enum(["UNDERLINE", "STRIKETHROUGH"]).optional(),
  textCase: z.enum(["UPPER", "LOWER", "TITLE"]).optional(),
  link: z.string().optional(),
});

export const fontRefSchema = z.object({
  family: z.string().min(1),
  style: z.string().min(1),
  weight: fontWeightSchema,
  usedBy: z.number().int().min(0),
});

export type TextRun = z.infer<typeof textRunSchema>;
export type FontRef = z.infer<typeof fontRefSchema>;

export interface RunCoverageProblem {
  runIndex?: number;
  message: string;
}

export function findRunCoverageProblem(
  characterCount: number,
  runs: readonly Pick<TextRun, "start" | "end">[],
): RunCoverageProblem | null {
  let coveredUntil = 0;

  for (const [runIndex, run] of runs.entries()) {
    const startsWhereLastEnded = run.start === coveredUntil;
    const isEmpty = run.end <= run.start;
    if (!startsWhereLastEnded || isEmpty) {
      return {
        runIndex,
        message: `runs must cover the text in order without gaps: expected start ${coveredUntil}, got ${run.start}–${run.end}`,
      };
    }
    coveredUntil = run.end;
  }

  if (coveredUntil !== characterCount) {
    return {
      message: `runs end at ${coveredUntil} but the text has ${characterCount} characters`,
    };
  }
  return null;
}
