import type { TextRun } from "@markup2frame/schema/types";
import type { CharacterSpan, RunStyle } from "../types/index.ts";

export function buildRuns(spans: CharacterSpan[], styles: RunStyle[]): TextRun[] {
  const runs: TextRun[] = [];

  spans.forEach((span, index) => {
    const style = styles[index];
    const isEmpty = span.end <= span.start;
    if (style === undefined || isEmpty) {
      return;
    }

    const previousRun = runs.at(-1);
    if (previousRun !== undefined && hasSameStyle(previousRun, style)) {
      previousRun.end = span.end;
    } else {
      runs.push({ ...style, start: span.start, end: span.end });
    }
  });
  return runs;
}

function hasSameStyle(run: TextRun, style: RunStyle): boolean {
  const withoutPosition = (runOrStyle: RunStyle): string =>
    JSON.stringify({ ...runOrStyle, start: 0, end: 0 });

  return withoutPosition(run) === withoutPosition(style);
}
