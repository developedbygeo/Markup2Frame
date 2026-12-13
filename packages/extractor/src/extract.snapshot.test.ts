import type { Browser } from "playwright";
import { chromium } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bundleExtractor, extractFixture } from "./testing/browser-extraction.ts";
import { fixtureSnapshotPath, listFixtureNames } from "./testing/fixtures.ts";

const BROWSER_START_TIMEOUT = 60_000;
const BROWSER_STOP_TIMEOUT = 60_000;
const EXTRACTION_TIMEOUT = 30_000;
const FIXED_CAPTURE_TIME = "2026-01-01T00:00:00.000Z";

describe("extracted trees in chromium", () => {
  let browser: Browser;
  let extractorBundle: string;

  beforeAll(async () => {
    extractorBundle = await bundleExtractor();
    browser = await chromium.launch();
  }, BROWSER_START_TIMEOUT);

  afterAll(async () => {
    await browser.close();
  }, BROWSER_STOP_TIMEOUT);

  it.each(listFixtureNames())(
    "match the committed snapshot for the %s fixture",
    async (fixtureName) => {
      const { tree } = await extractFixture(browser, extractorBundle, fixtureName);
      const comparableTree = {
        ...tree,
        source: { ...tree.source, capturedAt: FIXED_CAPTURE_TIME },
      };

      const serializedTree = `${JSON.stringify(comparableTree, null, 2)}\n`;

      await expect(serializedTree).toMatchFileSnapshot(fixtureSnapshotPath(fixtureName));
    },
    EXTRACTION_TIMEOUT,
  );
});
