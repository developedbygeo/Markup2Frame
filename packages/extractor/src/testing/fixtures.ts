import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

export const FIXTURES_ROOT = path.resolve(import.meta.dirname, "../../../../fixtures");

export function fixturePagePath(fixtureName: string): string {
  return path.join(FIXTURES_ROOT, fixtureName, "index.html");
}

export function fixtureSnapshotPath(fixtureName: string): string {
  return path.join(FIXTURES_ROOT, fixtureName, "tree.json");
}

export function listFixtureNames(): string[] {
  return readdirSync(FIXTURES_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(fixturePagePath(entry.name)))
    .map((entry) => entry.name)
    .sort();
}
