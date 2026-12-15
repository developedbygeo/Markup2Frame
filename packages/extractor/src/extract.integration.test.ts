import { parseTree } from "@markup2frame/schema";
import type { Browser } from "playwright";
import { chromium, webkit } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bundleExtractor, extractFixture } from "./testing/browser-extraction.ts";
import { listFixtureNames } from "./testing/fixtures.ts";
import { resolvePendingImages } from "./testing/resolve-pending-images.ts";
import { allNodes, findFrame, findRect, findText, textNodes } from "./testing/tree-queries.ts";
import type { ExtractionResult } from "./types/index.ts";

const BROWSER_START_TIMEOUT = 60_000;
const BROWSER_STOP_TIMEOUT = 60_000;
const EXTRACTION_TIMEOUT = 30_000;
const WHITE = { r: 1, g: 1, b: 1, a: 1 };

describe.each([
  { engine: "chromium", browserType: chromium },
  { engine: "webkit", browserType: webkit },
])("extract in $engine", ({ browserType }) => {
  let browser: Browser;
  let extractorBundle: string;

  const extract = (fixtureName: string, viewportWidth?: number): Promise<ExtractionResult> =>
    extractFixture(browser, extractorBundle, fixtureName, viewportWidth);

  beforeAll(async () => {
    extractorBundle = await bundleExtractor();
    browser = await browserType.launch();
  }, BROWSER_START_TIMEOUT);

  afterAll(async () => {
    await browser.close();
  }, BROWSER_STOP_TIMEOUT);

  it.each(listFixtureNames())(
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
    "turns the button into a hugging horizontal auto layout",
    async () => {
      const { tree } = await extract("button");

      const button = findFrame(tree, "div.button");

      expect(button).toMatchObject({
        layout: {
          mode: "HORIZONTAL",
          gap: 8,
          padding: [12, 20, 12, 20],
          primaryAlign: "CENTER",
          counterAlign: "CENTER",
        },
        sizing: { h: "HUG", v: "HUG" },
      });
      expect(button.children.map((child) => child.type)).toEqual(["FRAME", "TEXT"]);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "turns the card into a vertical auto layout whose children fill its width",
    async () => {
      const { tree } = await extract("card");

      const card = findFrame(tree, "div.card");

      expect(card).toMatchObject({
        layout: { mode: "VERTICAL", gap: 16, padding: [16, 16, 16, 16] },
        sizing: { h: "FIXED", v: "HUG" },
      });
      expect(card.children.map((child) => [child.type, child.sizing?.h])).toEqual([
        ["RECT", "FILL"],
        ["TEXT", "FILL"],
        ["TEXT", "FILL"],
      ]);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "maps space-between and keeps the row at its measured width",
    async () => {
      const { tree } = await extract("flex-layout");

      expect(findFrame(tree, "header.toolbar")).toMatchObject({
        layout: {
          primaryAlign: "SPACE_BETWEEN",
          counterAlign: "CENTER",
          padding: [12, 16, 12, 16],
        },
        sizing: { h: "FIXED", v: "HUG" },
      });
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "lets a growing child fill the row",
    async () => {
      const { tree } = await extract("flex-layout");

      expect(findFrame(tree, "div.main")).toMatchObject({
        width: 268,
        layoutGrow: 1,
        sizing: { h: "FILL" },
      });
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "maps a wrapping row with separate gaps",
    async () => {
      const { tree } = await extract("flex-layout");

      expect(findFrame(tree, "ul.tags").layout).toMatchObject({
        wrap: true,
        gap: 8,
        counterGap: 12,
      });
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "falls back to absolute positions when a margin moves a child",
    async () => {
      const { tree } = await extract("flex-layout");

      const pushed = findFrame(tree, "div.pushed");

      expect(pushed.layout).toBeUndefined();
      expect(pushed.children.map((child) => child.x)).toEqual([8, 344]);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "keeps an absolutely positioned child out of the auto layout flow",
    async () => {
      const { tree } = await extract("flex-layout");

      const host = findFrame(tree, "div.badge-host");

      expect(host.layout).toBeDefined();
      expect(findFrame(tree, "span.badge")).toMatchObject({
        layoutPositioning: "ABSOLUTE",
        x: 388,
        y: -4,
      });
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "joins inline pseudo-elements with the text around them",
    async () => {
      const { tree } = await extract("pseudo-elements");

      expect(findText(tree, "“A quoted").characters).toBe("“A quoted sentence”");
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "turns a pseudo-element with empty content into a frame of its own",
    async () => {
      const { tree } = await extract("pseudo-elements");

      const divided = findFrame(tree, "p.divided");

      expect(divided.children[0]).toMatchObject({
        type: "FRAME",
        name: "::before",
        width: 320,
        height: 2,
        fills: [{ type: "SOLID" }],
      });
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "warns about pseudo-element content it cannot reproduce",
    async () => {
      const { tree } = await extract("pseudo-elements");

      expect(tree.warnings).toEqual([
        {
          code: "UNSUPPORTED_CSS",
          message: expect.stringContaining("counter(step)") as string,
        },
      ]);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "warns about a background it cannot map and leaves the node unfilled",
    async () => {
      const { tree } = await extract("gradients");

      expect(tree.warnings).toMatchObject([
        { code: "UNSUPPORTED_CSS", message: "background-image: repeating-linear-gradient" },
      ]);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "scrolls through the page so content that waits for scrolling is visible",
    async () => {
      const { tree } = await extract("scroll-reveal");

      const revealed = findFrame(tree, "div.reveal");

      expect(revealed.opacity).toBeUndefined();
      expect(revealed.y).toBe(1640);
      expect(tree.warnings).toEqual([]);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "puts content with a z-index above a decoration that comes later in the page",
    async () => {
      const { tree } = await extract("stacking");

      const panel = findFrame(tree, "div.panel");

      expect(panel.children.map((child) => child.name)).toEqual(["::after", "div.content"]);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "puts a negative z-index below the content before it",
    async () => {
      const { tree } = await extract("stacking");

      const layers = findFrame(tree, "div.layers");

      expect(layers.children.map((child) => child.name)).toEqual([
        "div.backdrop",
        "Label above the backdrop",
      ]);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "copies strokes that come from CSS rules into the SVG markup",
    async () => {
      const { tree } = await extract("inline-svg");

      const connector = allNodes(tree).find((node) => node.name === "svg.connector");
      const markup = connector?.type === "SVG" ? connector.markup : "";

      expect(markup).toContain('fill="none"');
      expect(markup).toContain('stroke="rgb(20, 83, 45)"');
      expect(markup).toContain('stroke-width="2"');
      expect(markup).toContain('stroke-dasharray="6, 6"');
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

  it(
    "lays a responsive page out for the width it is rendered at",
    async () => {
      const wide = await extract("responsive", 1440);
      const narrow = await extract("responsive", 390);

      expect(wide.tree.roots[0]?.viewport.width).toBe(1440);
      expect(findFrame(wide.tree, "div.plans").layout).toMatchObject({
        mode: "HORIZONTAL",
        gap: 24,
      });
      expect(findText(wide.tree, "Plans").runs[0]?.size).toBe(32);

      expect(narrow.tree.roots[0]).toMatchObject({ width: 390, viewport: { width: 390 } });
      expect(findFrame(narrow.tree, "div.plans").layout).toMatchObject({
        mode: "VERTICAL",
        gap: 12,
      });
      expect(findText(narrow.tree, "Plans").runs[0]?.size).toBe(24);
      expect(textNodes(narrow.tree).map((text) => text.characters)).not.toContain(
        "Prices exclude tax.",
      );
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "turns a grid of equal fractions into a Figma grid",
    async () => {
      const { tree } = await extract("grid-layout");

      const cards = findFrame(tree, "div.cards");

      expect(cards.layout).toMatchObject({
        mode: "GRID",
        gap: 16,
        counterGap: 16,
        grid: {
          columns: [
            { type: "FLEX", value: 1 },
            { type: "FLEX", value: 1 },
            { type: "FLEX", value: 1 },
          ],
          rows: [
            { type: "FIXED", value: 48 },
            { type: "FIXED", value: 48 },
          ],
        },
      });
      expect(cards.children.map((card) => card.gridCell)).toEqual([
        { row: 0, column: 0 },
        { row: 0, column: 1 },
        { row: 0, column: 2 },
        { row: 1, column: 0 },
        { row: 1, column: 1 },
      ]);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "keeps fixed tracks and spans in a grid",
    async () => {
      const { tree } = await extract("grid-layout");

      const dashboard = findFrame(tree, "div.dashboard");

      expect(dashboard.layout?.grid?.columns).toEqual([
        { type: "FIXED", value: 160 },
        { type: "FLEX", value: 1 },
        { type: "FIXED", value: 120 },
      ]);
      expect(dashboard.children[0]?.gridCell).toEqual({ row: 0, column: 0, columnSpan: 2 });
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "warns when a grid has to keep fixed positions",
    async () => {
      const { tree } = await extract("grid-layout");

      const pushed = findFrame(tree, "div.pushed");

      expect(pushed.layout).toBeUndefined();
      expect(tree.warnings).toEqual([
        expect.objectContaining({ code: "GRID_FALLBACK_ABSOLUTE", nodeId: pushed.id }),
      ]);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "keeps children centred in their grid cells",
    async () => {
      const { tree } = await extract("grid-layout");

      const icons = findFrame(tree, "div.icons");

      expect(icons.layout?.mode).toBe("GRID");
      expect(icons.children.map((icon) => icon.gridCell)).toEqual([
        { row: 0, column: 0, horizontalAlign: "CENTER", verticalAlign: "CENTER" },
        { row: 0, column: 1, horizontalAlign: "CENTER", verticalAlign: "CENTER" },
        { row: 0, column: 2, horizontalAlign: "CENTER", verticalAlign: "CENTER" },
        { row: 0, column: 3, horizontalAlign: "CENTER", verticalAlign: "CENTER" },
      ]);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "turns a single-column grid into a column of auto layout",
    async () => {
      const { tree } = await extract("grid-layout");

      expect(findFrame(tree, "div.list")).toMatchObject({
        layout: { mode: "VERTICAL", gap: 8 },
        sizing: { h: "FIXED", v: "HUG" },
      });
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "stacks evenly spaced blocks when smart layout is on",
    async () => {
      const { tree } = await extract("block-flow");

      expect(findFrame(tree, "div.stack")).toMatchObject({
        layout: { mode: "VERTICAL", gap: 12, padding: [24, 24, 24, 24], counterAlign: "MIN" },
        sizing: { h: "FIXED", v: "HUG" },
      });
      expect(findFrame(tree, "div.section").layout).toMatchObject({ counterAlign: "CENTER" });
      expect(findFrame(tree, "div.uneven").layout).toBeUndefined();
      expect(findFrame(tree, "div.side-by-side").layout).toBeUndefined();
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "tells hugging, filling and fixed sizes apart",
    async () => {
      const { tree } = await extract("sizing");

      expect(findFrame(tree, "div.hugging").sizing).toEqual({ h: "HUG", v: "HUG" });
      expect(findFrame(tree, "div.declared").sizing).toEqual({ h: "FIXED", v: "FIXED" });
      expect(findFrame(tree, "div.field")).toMatchObject({
        layoutGrow: 1,
        sizing: { h: "FILL", v: "FIXED" },
      });
      expect(findFrame(tree, "div.full").sizing).toEqual({ h: "FILL", v: "FIXED" });
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "maps radial and conic gradients",
    async () => {
      const { tree } = await extract("radial-gradients");

      const swatches = allNodes(tree).filter((node) => node.type === "FRAME");

      expect(swatches.map((swatch) => swatch.fills.at(-1)?.type)).toEqual([
        "GRADIENT_RADIAL",
        "GRADIENT_RADIAL",
        "GRADIENT_RADIAL",
        "GRADIENT_ANGULAR",
        "GRADIENT_ANGULAR",
      ]);
      expect(swatches[1]?.fills.at(-1)).toMatchObject({
        transform: [
          [1.5, 0, 0.125],
          [0, 0.75, 0.25],
        ],
      });
      expect(tree.warnings).toEqual([]);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "maps blur filters to layer and background blur",
    async () => {
      const { tree } = await extract("blur");

      expect(findFrame(tree, "div.glow").effects).toEqual([{ type: "LAYER_BLUR", radius: 12 }]);
      expect(findFrame(tree, "div.frosted").effects).toEqual([
        { type: "BACKGROUND_BLUR", radius: 20 },
      ]);
      expect(findFrame(tree, "div.mixed").effects).toEqual([{ type: "LAYER_BLUR", radius: 4 }]);
      expect(tree.warnings).toMatchObject([
        { code: "UNSUPPORTED_CSS", message: "filter: saturate" },
      ]);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "records rotation and measures the box before it is turned",
    async () => {
      const { tree } = await extract("rotation");

      const badge = findFrame(tree, "div.badge");
      const corner = findFrame(tree, "div.corner");

      expect(badge).toMatchObject({ rotation: -8, height: 32 });
      expect(badge.children[0]).toMatchObject({ type: "TEXT", x: 12, y: 6, height: 20 });
      expect(corner).toMatchObject({ rotation: 30, width: 120, height: 40 });
      expect(corner.x).toBeCloseTo(101.96, 1);
      expect(findFrame(tree, "div.chevron")).toMatchObject({ rotation: 90, width: 16, height: 24 });
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "warns about a transform only when it changes the shape",
    async () => {
      const { tree } = await extract("rotation");

      expect(findFrame(tree, "div.moved")).toMatchObject({ x: 80, width: 120 });
      expect(tree.warnings).toEqual([
        expect.objectContaining({
          message: "transform",
          nodeId: findFrame(tree, "div.skewed").id,
        }),
      ]);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "cuts text short where the page does",
    async () => {
      const { tree } = await extract("truncation");

      expect(findText(tree, "A title")).toMatchObject({
        width: 220,
        autoResize: "HEIGHT",
        maxLines: 1,
        truncation: "ENDING",
        lineCount: 1,
      });
      expect(findText(tree, "A description")).toMatchObject({
        height: 40,
        maxLines: 2,
        truncation: "ENDING",
        lineCount: 2,
      });
      expect(findText(tree, "Short text")).toMatchObject({ maxLines: 4, lineCount: 1 });
      expect(findText(tree, "A line that is clipped").truncation).toBeUndefined();
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "shows the text inside form controls",
    async () => {
      const { tree } = await extract("form-controls");

      expect(findText(tree, "Ada Lovelace")).toMatchObject({
        x: 13,
        width: 214,
        autoResize: "NONE",
        verticalAlign: "CENTER",
        maxLines: 1,
      });
      expect(findText(tree, "you@example.com").runs[0]?.fills).toEqual([
        { type: "SOLID", color: { r: 161 / 255, g: 161 / 255, b: 170 / 255, a: 1 } },
      ]);
      expect(findText(tree, "••••••").characters).toBe("••••••");
      expect(findText(tree, "First line")).toMatchObject({
        characters: "First line\nSecond line",
        verticalAlign: "TOP",
      });
      expect(findText(tree, "Yearly").characters).toBe("Yearly");
      expect(findText(tree, "Send").align).toBe("CENTER");
      expect(findText(tree, "Cancel").characters).toBe("Cancel");
      expect(tree.warnings).toMatchObject([{ message: `input type="checkbox"` }]);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "reads the colours and lengths declared as custom properties on the root",
    async () => {
      const { tree } = await extract("repeated-cards");

      expect(tree.variables).toEqual([
        {
          name: "--color-brand",
          type: "COLOR",
          value: { r: 37 / 255, g: 99 / 255, b: 235 / 255, a: 1 },
        },
        {
          name: "--color-surface",
          type: "COLOR",
          value: { r: 244 / 255, g: 244 / 255, b: 245 / 255, a: 1 },
        },
        {
          name: "--color-ink",
          type: "COLOR",
          value: { r: 24 / 255, g: 24 / 255, b: 27 / 255, a: 1 },
        },
        { name: "--space-4", type: "NUMBER", value: 16 },
        { name: "--space-6", type: "NUMBER", value: 24 },
        { name: "--radius-card", type: "NUMBER", value: 12 },
      ]);
    },
    EXTRACTION_TIMEOUT,
  );

  it(
    "lists no variables for a page without custom properties",
    async () => {
      const { tree } = await extract("button");

      expect(tree.variables).toBeUndefined();
    },
    EXTRACTION_TIMEOUT,
  );
});
