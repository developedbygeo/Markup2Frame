import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { ExtractionOptions } from "../types/index.ts";

export const FIXTURES_ROOT = path.resolve(import.meta.dirname, "../../../../fixtures");

export function fixturePagePath(fixtureName: string): string {
  return path.join(FIXTURES_ROOT, fixtureName, "index.html");
}

export function fixtureSnapshotPath(fixtureName: string): string {
  return path.join(FIXTURES_ROOT, fixtureName, "tree.json");
}

export function readFixtureOptions(fixtureName: string): Partial<ExtractionOptions> {
  const optionsPath = path.join(FIXTURES_ROOT, fixtureName, "options.json");
  if (!existsSync(optionsPath)) {
    return {};
  }
  return JSON.parse(readFileSync(optionsPath, "utf8")) as Partial<ExtractionOptions>;
}

export function listFixtureNames(): string[] {
  return readdirSync(FIXTURES_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(fixturePagePath(entry.name)))
    .map((entry) => entry.name)
    .sort();
}
