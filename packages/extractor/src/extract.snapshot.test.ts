import path from "node:path";
import type { Browser } from "playwright";
import { chromium } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bundleExtractor, extractFixture, FIXTURES_ROOT } from "./testing/browser-extraction.ts";

const BROWSER_START_TIMEOUT = 60_000;
const EXTRACTION_TIMEOUT = 30_000;
const FIXED_CAPTURE_TIME = "2026-01-01T00:00:00.000Z";
const FIXTURE_NAMES = ["button", "card", "text-runs", "flex-layout"];

describe("extracted trees in chromium", () => {
  let browser: Browser;
  let extractorBundle: string;

  beforeAll(async () => {
    extractorBundle = await bundleExtractor();
    browser = await chromium.launch();
  }, BROWSER_START_TIMEOUT);

  afterAll(async () => {
    await browser.close();
  });

  it.each(FIXTURE_NAMES)(
    "match the committed snapshot for the %s fixture",
    async (fixtureName) => {
      const { tree } = await extractFixture(browser, extractorBundle, fixtureName);
      const comparableTree = {
        ...tree,
        source: { ...tree.source, capturedAt: FIXED_CAPTURE_TIME },
      };

      const serializedTree = `${JSON.stringify(comparableTree, null, 2)}\n`;

      await expect(serializedTree).toMatchFileSnapshot(
        path.join(FIXTURES_ROOT, fixtureName, "tree.json"),
      );
    },
    EXTRACTION_TIMEOUT,
  );
});
