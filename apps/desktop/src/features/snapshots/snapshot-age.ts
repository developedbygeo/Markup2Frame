const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function snapshotAgeLabel(createdAt: number, now: number): string {
  const age = now - createdAt;
  if (age < MINUTE) {
    return "Just now";
  }
  if (age < HOUR) {
    return agoLabel(Math.floor(age / MINUTE), "minute");
  }
  if (age < DAY) {
    return agoLabel(Math.floor(age / HOUR), "hour");
  }
  return agoLabel(Math.floor(age / DAY), "day");
}

function agoLabel(count: number, unit: string): string {
  return count === 1 ? `1 ${unit} ago` : `${count} ${unit}s ago`;
}
