import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import type { Browser } from "playwright";
import type { ExtractionResult } from "../types/index.ts";

const PACKAGE_ROOT = path.resolve(import.meta.dirname, "../..");
export const FIXTURES_ROOT = path.resolve(PACKAGE_ROOT, "../../fixtures");
const VIEWPORT = { width: 1440, height: 900 };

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
): Promise<ExtractionResult> {
  const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  try {
    const fixtureUrl = pathToFileURL(path.join(FIXTURES_ROOT, fixtureName, "index.html"));
    await page.goto(fixtureUrl.href);
    await page.addScriptTag({ content: extractorBundle });

    const result = await page.evaluate(() => window.__M2F_EXTRACT__?.());
    if (result === undefined) {
      throw new Error("The extractor bundle did not define window.__M2F_EXTRACT__");
    }
    return result;
  } finally {
    await page.close();
  }
}
