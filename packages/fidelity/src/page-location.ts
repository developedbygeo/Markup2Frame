import { existsSync, statSync } from "node:fs";
import path from "node:path";
import type { PageLocation } from "./types/index.ts";

const INDEX_FILE_NAME = "index.html";
const SAFE_NAME = /[^A-Za-z0-9._-]+/g;

export function locatePage(page: string, fixturesFolder: string): PageLocation | null {
  const candidates = [path.join(fixturesFolder, page), path.resolve(page)];

  for (const candidate of candidates) {
    if (!existsSync(candidate)) {
      continue;
    }
    if (statSync(candidate).isFile()) {
      return { name: nameFrom(path.dirname(candidate)), filePath: candidate };
    }
    const indexFile = path.join(candidate, INDEX_FILE_NAME);
    if (existsSync(indexFile)) {
      return { name: nameFrom(candidate), filePath: indexFile };
    }
  }
  return null;
}

function nameFrom(folder: string): string {
  const name = path.basename(folder).replace(SAFE_NAME, "-");
  return name === "" ? "page" : name;
}
