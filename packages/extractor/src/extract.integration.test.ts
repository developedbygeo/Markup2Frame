import { parseTree } from "@markup2frame/schema";
import type { Browser } from "playwright";
import { chromium, webkit } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bundleExtractor, extractFixture } from "./testing/browser-extraction.ts";
import { resolvePendingImages } from "./testing/resolve-pending-images.ts";
import { findFrame, findRect, findText, textNodes } from "./testing/tree-queries.ts";
import type { ExtractionResult } from "./types/index.ts";

const BROWSER_START_TIMEOUT = 60_000;
const EXTRACTION_TIMEOUT = 30_000;
const WHITE = { r: 1, g: 1, b: 1, a: 1 };

describe.each([
  { engine: "chromium", browserType: chromium },
  { engine: "webkit", browserType: webkit },
])("extract in $engine", ({ browserType }) => {
  let browser: Browser;
  let extractorBundle: string;

  const extract = (fixtureName: string): Promise<ExtractionResult> =>
    extractFixture(browser, extractorBundle, fixtureName);

  beforeAll(async () => {
    extractorBundle = await bundleExtractor();
    browser = await browserType.launch();
  }, BROWSER_START_TIMEOUT);

  afterAll(async () => {
    await browser.close();
  });

  it.each(["button", "card", "text-runs"])(
    "produces a valid Design Tree for the %s fixture",
    async (fixtureName) => {
      const result = await extract(fixtureName);

      const parsed = parseTree(resolvePendingImages(result));

      expect(parsed).toMatchObject({ ok: true });
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "reads the button's box styles",
    async () => {
      const { tree } = await extract("button");

      const button = findFrame(tree, "div.button");

      expect(button).toMatchObject({
        x: 40,
        y: 40,
        height: 50,
        radius: [8, 8, 8, 8],
        strokes: { weights: [1, 1, 1, 1], align: "INSIDE" },
        effects: [{ type: "DROP_SHADOW", x: 0, y: 4, blur: 12, spread: 0 }],
      });
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "keeps an empty element that has a size and a background",
    async () => {
      const { tree } = await extract("button");

      expect(findFrame(tree, "span.dot")).toMatchObject({ width: 8, height: 8, children: [] });
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "reads a single-line label as hugging text",
    async () => {
      const { tree } = await extract("button");

      const label = findText(tree, "Get started");

      expect(label).toMatchObject({
        characters: "Get started",
        autoResize: "WIDTH_AND_HEIGHT",
        lineCount: 1,
        height: 24,
        runs: [
          {
            start: 0,
            end: 11,
            size: 16,
            font: { family: "Arial", style: "Bold", weight: 700 },
            lineHeight: { unit: "PIXELS", value: 24 },
            fills: [{ type: "SOLID", color: WHITE }],
          },
        ],
      });
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "turns an image element into a rectangle with a pending image fill",
    async () => {
      const result = await extract("card");

      const image = findRect(result.tree, "Abstract gradient landscape");

      expect(image).toMatchObject({
        width: 286,
        height: 162,
        radius: [8, 8, 8, 8],
        fills: [{ type: "IMAGE", assetId: "pending:1", scaleMode: "FILL" }],
      });
      expect(result.pendingImages).toHaveLength(1);
      expect(result.pendingImages[0]?.url).toMatch(/fixtures\/card\/image\.svg$/);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "gives wrapping text the width of its container",
    async () => {
      const { tree } = await extract("card");

      const paragraph = findText(tree, "A short paragraph");

      expect(paragraph).toMatchObject({
        autoResize: "HEIGHT",
        lineCount: 3,
        x: 0,
        y: 0,
        width: 286,
        height: 60,
      });
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "merges inline elements into one text node with a run per style",
    async () => {
      const { tree } = await extract("text-runs");

      const [paragraph, ...otherTextNodes] = textNodes(tree);
      const runSummaries = paragraph?.runs.map((run) => ({
        text: paragraph.characters.slice(run.start, run.end),
        style: run.font.style,
        decoration: run.decoration,
        link: run.link,
      }));

      expect(otherTextNodes).toEqual([]);
      expect(paragraph?.lineCount).toBe(4);
      expect(runSummaries).toEqual([
        { text: "This paragraph mixes plain text with ", style: "Regular" },
        { text: "a bold run", style: "Bold" },
        { text: ", then ", style: "Regular" },
        {
          text: "a link that is underlined",
          style: "Regular",
          decoration: "UNDERLINE",
          link: "https://example.com",
        },
        { text: ", and finally ", style: "Regular" },
        { text: "a colored span", style: "Regular" },
        {
          text: ". It is long enough to wrap across several lines so each run can start on one line and end on the next.",
          style: "Regular",
        },
      ]);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "records each font once with the number of runs that use it",
    async () => {
      const { tree } = await extract("text-runs");

      expect(tree.fonts).toEqual([
        { family: "Arial", style: "Regular", weight: 400, usedBy: 6 },
        { family: "Arial", style: "Bold", weight: 700, usedBy: 1 },
      ]);
    },
    EXTRACTION_TIMEOUT,
  );
});
