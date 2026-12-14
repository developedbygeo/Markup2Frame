import type { CellAlign, TrackEdges, TrackPlacement, TrackSpan } from "../types/index.ts";

const MAX_POSITION_DRIFT = 2;

export function trackEdgesOf(sizes: number[], gap: number, firstTrackStart: number): TrackEdges[] {
  let start = firstTrackStart;
  return sizes.map((size) => {
    const edges: TrackEdges = { start, end: start + size };
    start += size + gap;
    return edges;
  });
}

export function locateInTracks(
  itemStart: number,
  itemEnd: number,
  tracks: TrackEdges[],
): TrackPlacement | null {
  const tracksStartingBeforeItem = tracks.filter(
    (track) => track.start <= itemStart + MAX_POSITION_DRIFT,
  );
  const firstTrack = tracksStartingBeforeItem.length - 1;
  const lastTrack = tracks.findIndex(
    (track, index) => index >= firstTrack && track.end >= itemEnd - MAX_POSITION_DRIFT,
  );
  if (firstTrack === -1 || lastTrack === -1) {
    return null;
  }

  const span: TrackSpan = { index: firstTrack, span: lastTrack - firstTrack + 1 };
  const area = spannedEdges(span, tracks);
  const align = area === null ? null : alignWithin(itemStart, itemEnd, area);
  return align === null ? null : { ...span, align };
}

function alignWithin(itemStart: number, itemEnd: number, area: TrackEdges): CellAlign | null {
  if (isClose(itemStart, area.start)) {
    return "MIN";
  }
  if (isClose(itemStart + itemEnd, area.start + area.end)) {
    return "CENTER";
  }
  return isClose(itemEnd, area.end) ? "MAX" : null;
}

function spannedEdges(span: TrackSpan, tracks: TrackEdges[]): TrackEdges | null {
  const firstTrack = tracks[span.index];
  const lastTrack = tracks[span.index + span.span - 1];
  return firstTrack === undefined || lastTrack === undefined
    ? null
    : { start: firstTrack.start, end: lastTrack.end };
}

export function spannedSize(span: TrackSpan, tracks: TrackEdges[]): number {
  const area = spannedEdges(span, tracks);
  return area === null ? 0 : area.end - area.start;
}

export function spansOverlap(first: TrackSpan, second: TrackSpan): boolean {
  return first.index < second.index + second.span && second.index < first.index + first.span;
}

function isClose(first: number, second: number): boolean {
  return Math.abs(first - second) <= MAX_POSITION_DRIFT;
}
