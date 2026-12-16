import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const VIEWPORT_HEIGHT = 900;

export async function screenshotPage(filePath: string, viewportWidth: number): Promise<Uint8Array> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: viewportWidth, height: VIEWPORT_HEIGHT },
      deviceScaleFactor: 1,
    });
    await page.goto(pathToFileURL(filePath).href, { waitUntil: "load" });
    await page.waitForFunction("document.fonts.status === 'loaded'");
    return await page.screenshot({ fullPage: true, animations: "disabled", type: "png" });
  } finally {
    await browser.close();
  }
}
