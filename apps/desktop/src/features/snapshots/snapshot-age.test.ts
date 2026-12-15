import { describe, expect, it } from "vitest";
import { snapshotAgeLabel } from "./snapshot-age";

const NOW = 1_800_000_000_000;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("snapshotAgeLabel", () => {
  it.each([
    [0, "Just now"],
    [MINUTE - 1, "Just now"],
    [MINUTE, "1 minute ago"],
    [59 * MINUTE, "59 minutes ago"],
    [HOUR, "1 hour ago"],
    [23 * HOUR, "23 hours ago"],
    [DAY, "1 day ago"],
    [3 * DAY, "3 days ago"],
  ])("describes an age of %d ms as %s", (age, label) => {
    expect(snapshotAgeLabel(NOW - age, NOW)).toBe(label);
  });

  it("treats a snapshot from a clock that ran ahead as new", () => {
    expect(snapshotAgeLabel(NOW + MINUTE, NOW)).toBe("Just now");
  });
});
