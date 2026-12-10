import type { RunCoverageProblem, TextRun } from "./types/text.ts";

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
