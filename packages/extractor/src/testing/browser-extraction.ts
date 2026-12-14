import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import type { Browser } from "playwright";
import type { ExtractionResult } from "../types/index.ts";
import { fixturePagePath, readFixtureOptions } from "./fixtures.ts";

const PACKAGE_ROOT = path.resolve(import.meta.dirname, "../..");
const DEFAULT_VIEWPORT_WIDTH = 1440;
const VIEWPORT_HEIGHT = 900;

export async function bundleExtractor(): Promise<string> {
  const result = await build({
    entryPoints: [path.join(PACKAGE_ROOT, "src/index.ts")],
    bundle: true,
    format: "iife",
    write: false,
  });

  const [bundle] = result.outputFiles;
  if (bundle === undefined) {
    throw new Error("esbuild produced no output for the extractor bundle");
  }
  return bundle.text;
}

export async function extractFixture(
  browser: Browser,
  extractorBundle: string,
  fixtureName: string,
  viewportWidth = DEFAULT_VIEWPORT_WIDTH,
): Promise<ExtractionResult> {
  const page = await browser.newPage({
    viewport: { width: viewportWidth, height: VIEWPORT_HEIGHT },
    deviceScaleFactor: 1,
  });
  try {
    const fixtureUrl = pathToFileURL(fixturePagePath(fixtureName));
    await page.goto(fixtureUrl.href);
    await page.addScriptTag({ content: extractorBundle });

    const result = await page.evaluate(
      (options) => window.__M2F_EXTRACT__?.(options),
      readFixtureOptions(fixtureName),
    );
    if (result === undefined) {
      throw new Error("The extractor bundle did not define window.__M2F_EXTRACT__");
    }
    return result;
  } finally {
    await page.close();
  }
}
