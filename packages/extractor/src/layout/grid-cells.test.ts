import { describe, expect, it } from "vitest";
import { locateInTracks, spannedSize, spansOverlap, trackEdgesOf } from "./grid-cells.ts";

const THREE_COLUMNS = trackEdgesOf([100, 100, 100], 10, 20);

describe("trackEdgesOf", () => {
  it("places each track after the previous one and the gap", () => {
    expect(THREE_COLUMNS).toEqual([
      { start: 20, end: 120 },
      { start: 130, end: 230 },
      { start: 240, end: 340 },
    ]);
  });
});

describe("locateInTracks", () => {
  it("finds the track an item starts in", () => {
    expect(locateInTracks(130, 230, THREE_COLUMNS)).toEqual({ index: 1, span: 1, align: "MIN" });
  });

  it("counts the tracks an item reaches across", () => {
    expect(locateInTracks(20, 230, THREE_COLUMNS)).toEqual({ index: 0, span: 2, align: "MIN" });
  });

  it("keeps an item narrower than its track in that one track", () => {
    expect(locateInTracks(240, 280, THREE_COLUMNS)).toEqual({ index: 2, span: 1, align: "MIN" });
  });

  it("accepts an item that is up to 2 px away from the track start", () => {
    expect(locateInTracks(131.5, 230, THREE_COLUMNS)).toEqual({ index: 1, span: 1, align: "MIN" });
  });

  it("recognises an item centred in its track", () => {
    expect(locateInTracks(168, 192, THREE_COLUMNS)).toEqual({
      index: 1,
      span: 1,
      align: "CENTER",
    });
  });

  it("recognises an item at the end of its track", () => {
    expect(locateInTracks(206, 230, THREE_COLUMNS)).toEqual({ index: 1, span: 1, align: "MAX" });
  });

  it("finds nothing for an item that sits elsewhere inside a track", () => {
    expect(locateInTracks(150, 190, THREE_COLUMNS)).toBeNull();
  });

  it("finds nothing for an item that reaches past the last track", () => {
    expect(locateInTracks(240, 400, THREE_COLUMNS)).toBeNull();
  });
});

describe("spannedSize", () => {
  it("includes the gaps between spanned tracks", () => {
    expect(spannedSize({ index: 0, span: 2 }, THREE_COLUMNS)).toBe(210);
  });
});

describe("spansOverlap", () => {
  it("is true for spans that share a track", () => {
    expect(spansOverlap({ index: 0, span: 2 }, { index: 1, span: 1 })).toBe(true);
  });

  it("is false for spans next to each other", () => {
    expect(spansOverlap({ index: 0, span: 1 }, { index: 1, span: 1 })).toBe(false);
  });
});
