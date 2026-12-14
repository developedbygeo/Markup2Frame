import type { GridTrack } from "@markup2frame/schema/types";
import { parsePixels, splitOutsideParentheses } from "../styles/css-values.ts";

const SIZE_TOLERANCE = 0.5;
const FILLED_SPACE_TOLERANCE = 2;
const FIXED_REPEAT = /^repeat\(\s*(\d+)\s*,\s*(.+)\)$/;
const AUTO_REPEAT = /^repeat\(\s*auto-fi(?:ll|t)\s*,\s*(.+)\)$/;
const FLEX_FACTOR = /^(\d*\.?\d+)fr$/;
const MINMAX_UP_TO_FLEX_FACTOR = /^minmax\(.+,\s*(\d*\.?\d+)fr\s*\)$/;

export function parseResolvedTracks(resolvedTrackList: string): number[] {
  const sizes = splitTrackList(resolvedTrackList).map(parsePixels);
  return sizes.every((size) => size !== null) ? sizes : [];
}

export function expandTrackTemplate(template: string, trackCount: number): string[] | null {
  const entries = splitTrackList(template);
  const [onlyEntry] = entries;
  const autoRepeated = entries.length === 1 ? AUTO_REPEAT.exec(onlyEntry ?? "")?.[1] : undefined;
  if (autoRepeated !== undefined) {
    const repeatedTracks = splitTrackList(autoRepeated);
    return repeatedTracks.length === 1 ? Array<string>(trackCount).fill(autoRepeated) : null;
  }

  const tracks: string[] = [];
  for (const entry of entries) {
    const repeat = FIXED_REPEAT.exec(entry);
    if (entry.startsWith("repeat(") && repeat === null) {
      return null;
    }
    const repeatCount = repeat === null ? 1 : Number(repeat[1]);
    const repeatedTracks = repeat === null ? [entry] : splitTrackList(repeat[2] ?? "");
    for (let repetition = 0; repetition < repeatCount; repetition += 1) {
      tracks.push(...repeatedTracks);
    }
  }
  return tracks;
}

export function flexFactorOf(track: string): number | null {
  const factor = FLEX_FACTOR.exec(track)?.[1] ?? MINMAX_UP_TO_FLEX_FACTOR.exec(track)?.[1];
  return factor === undefined || Number(factor) === 0 ? null : Number(factor);
}

export function mapGridTracks(
  sizes: number[],
  template: string | null,
  gap: number,
  availableSize: number,
): GridTrack[] {
  const fixedTracks = sizes.map((size): GridTrack => ({ type: "FIXED", value: size }));
  const tracks = template === null ? null : expandTrackTemplate(template, sizes.length);
  if (tracks?.length !== sizes.length) {
    return fixedTracks;
  }

  const flexFactors = tracks.map(flexFactorOf);
  const usedSize = sizes.reduce((total, size) => total + size, 0) + gap * (sizes.length - 1);
  const fillsAvailableSize = Math.abs(usedSize - availableSize) <= FILLED_SPACE_TOLERANCE;
  if (!fillsAvailableSize || !sharesSpaceByFactor(sizes, flexFactors)) {
    return fixedTracks;
  }
  return fixedTracks.map((fixedTrack, index) => {
    const flexFactor = flexFactors[index] ?? null;
    return flexFactor === null ? fixedTrack : { type: "FLEX", value: flexFactor };
  });
}

function sharesSpaceByFactor(sizes: number[], flexFactors: (number | null)[]): boolean {
  let sizeOfOneFraction: number | null = null;
  return sizes.every((size, index) => {
    const flexFactor = flexFactors[index] ?? null;
    if (flexFactor === null) {
      return true;
    }
    sizeOfOneFraction ??= size / flexFactor;
    return Math.abs(size - flexFactor * sizeOfOneFraction) <= SIZE_TOLERANCE;
  });
}

function splitTrackList(trackList: string): string[] {
  return splitOutsideParentheses(trackList.trim(), " ").filter(
    (entry) => entry !== "" && entry !== "none" && !entry.startsWith("["),
  );
}
