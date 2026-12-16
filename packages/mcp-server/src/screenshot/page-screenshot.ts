import { BridgeError } from "../bridge/bridge-error.ts";
import type { Screenshot, WorkspacePage } from "../types/index.ts";

const VIEWPORT_HEIGHT = 900;
const TALLEST_SCREENSHOT = 6000;
const PAGE_LOAD_TIMEOUT = 20_000;

export async function screenshotWorkspacePage(
  workspacePage: WorkspacePage,
  viewportWidth: number,
): Promise<Screenshot> {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch().catch(() => {
    throw new BridgeError(
      "Chromium for screenshots is not installed. Run `pnpm exec playwright install chromium` once.",
    );
  });

  try {
    const page = await browser.newPage({
      viewport: { width: viewportWidth, height: VIEWPORT_HEIGHT },
      deviceScaleFactor: 1,
    });
    await page.route(`${workspacePage.bridgeOrigin}/**`, (route) => route.abort());
    await page.route(`${workspacePage.filesUrlPrefix}**`, (route) => {
      const request = route.request();
      if (request.method() !== "GET") {
        return route.abort();
      }
      return route.continue({
        headers: { ...request.headers(), authorization: `Bearer ${workspacePage.token}` },
      });
    });

    const reply = await page.goto(workspacePage.url, {
      waitUntil: "load",
      timeout: PAGE_LOAD_TIMEOUT,
    });
    if (!reply?.ok()) {
      throw new BridgeError(
        "The page of that workspace could not be loaded. Check the workspace id with list_workspaces.",
      );
    }
    await page.waitForFunction("document.fonts.status === 'loaded'");

    const pageHeight = Number(await page.evaluate("document.documentElement.scrollHeight"));
    const shownHeight = Math.min(Math.max(pageHeight, VIEWPORT_HEIGHT), TALLEST_SCREENSHOT);
    const png = await page.screenshot({
      type: "png",
      animations: "disabled",
      fullPage: true,
      clip: { x: 0, y: 0, width: viewportWidth, height: shownHeight },
    });
    return { png, shownHeight, pageHeight: Math.max(pageHeight, VIEWPORT_HEIGHT) };
  } finally {
    await browser.close();
  }
}
