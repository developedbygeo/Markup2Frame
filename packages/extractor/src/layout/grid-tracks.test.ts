import { describe, expect, it } from "vitest";
import {
  expandTrackTemplate,
  flexFactorOf,
  mapGridTracks,
  parseResolvedTracks,
} from "./grid-tracks.ts";

describe("parseResolvedTracks", () => {
  it("reads the track sizes the browser resolved", () => {
    expect(parseResolvedTracks("200px 512.89px 7.1px")).toEqual([200, 512.89, 7.1]);
  });

  it("skips line names", () => {
    expect(parseResolvedTracks("[start] 100px [end]")).toEqual([100]);
  });

  it("reads no tracks from a grid without any", () => {
    expect(parseResolvedTracks("none")).toEqual([]);
  });

  it("reads no tracks when a size is not in pixels", () => {
    expect(parseResolvedTracks("subgrid")).toEqual([]);
  });
});

describe("expandTrackTemplate", () => {
  it("repeats the tracks of a counted repeat", () => {
    expect(expandTrackTemplate("100px repeat(2, 1fr auto)", 5)).toEqual([
      "100px",
      "1fr",
      "auto",
      "1fr",
      "auto",
    ]);
  });

  it("fills an automatic repeat up to the number of tracks the browser made", () => {
    expect(expandTrackTemplate("repeat(auto-fill, minmax(150px, 1fr))", 3)).toEqual([
      "minmax(150px, 1fr)",
      "minmax(150px, 1fr)",
      "minmax(150px, 1fr)",
    ]);
  });

  it("gives up on an automatic repeat mixed with other tracks", () => {
    expect(expandTrackTemplate("100px repeat(auto-fit, 1fr)", 3)).toBeNull();
  });
});

describe("flexFactorOf", () => {
  it.each([
    ["1fr", 1],
    ["2.5fr", 2.5],
    ["minmax(0px, 2fr)", 2],
  ])("reads the share of %s", (track, factor) => {
    expect(flexFactorOf(track)).toBe(factor);
  });

  it.each(["200px", "auto", "minmax(100px, auto)", "0fr"])("finds no share in %s", (track) => {
    expect(flexFactorOf(track)).toBeNull();
  });
});

describe("mapGridTracks", () => {
  it("maps equal fractions to flexible tracks", () => {
    expect(mapGridTracks([200, 200, 200], "repeat(3, 1fr)", 10, 620)).toEqual([
      { type: "FLEX", value: 1 },
      { type: "FLEX", value: 1 },
      { type: "FLEX", value: 1 },
    ]);
  });

  it("keeps pixel tracks fixed next to flexible ones", () => {
    expect(mapGridTracks([100, 400, 200], "100px 2fr 1fr", 0, 700)).toEqual([
      { type: "FIXED", value: 100 },
      { type: "FLEX", value: 2 },
      { type: "FLEX", value: 1 },
    ]);
  });

  it("uses the resolved size of tracks sized by content", () => {
    expect(mapGridTracks([64, 300], "auto 300px", 0, 364)).toEqual([
      { type: "FIXED", value: 64 },
      { type: "FIXED", value: 300 },
    ]);
  });

  it("keeps resolved sizes when the browser did not share space by fraction", () => {
    expect(mapGridTracks([300, 100], "1fr 1fr", 0, 400)).toEqual([
      { type: "FIXED", value: 300 },
      { type: "FIXED", value: 100 },
    ]);
  });

  it("keeps resolved sizes when the tracks do not fill the grid", () => {
    expect(mapGridTracks([100, 100], "1fr 1fr", 0, 500)).toEqual([
      { type: "FIXED", value: 100 },
      { type: "FIXED", value: 100 },
    ]);
  });

  it("keeps resolved sizes for rows the browser added on its own", () => {
    expect(mapGridTracks([40, 40], "none", 0, 80)).toEqual([
      { type: "FIXED", value: 40 },
      { type: "FIXED", value: 40 },
    ]);
  });

  it("keeps resolved sizes when the declared tracks are unknown", () => {
    expect(mapGridTracks([50], null, 0, 50)).toEqual([{ type: "FIXED", value: 50 }]);
  });
});
