import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArguments, USAGE } from "./arguments.ts";
import { compareImages } from "./compare-images.ts";
import { fetchFigmaImage } from "./figma-image.ts";
import { locatePage } from "./page-location.ts";
import { screenshotPage } from "./page-screenshot.ts";
import { decodePng, encodePng } from "./png.ts";
import { fidelityReport } from "./report.ts";
import type { FidelityRequest, FigmaImageSource } from "./types/index.ts";

const REPOSITORY_ROOT = path.resolve(import.meta.dirname, "../../..");
const FIXTURES_FOLDER = path.join(REPOSITORY_ROOT, "fixtures");
const RESULTS_FOLDER = path.join(REPOSITORY_ROOT, ".m2f", "fidelity");
const TOKEN_VARIABLE = "FIGMA_TOKEN";

async function measureFidelity(request: FidelityRequest): Promise<string> {
  const location = locatePage(request.page, FIXTURES_FOLDER);
  if (location === null) {
    throw new Error(
      `"${request.page}" is not a fixture, an HTML file or a folder with an index.html.`,
    );
  }
  const outputFolder =
    request.outputFolder ?? path.join(RESULTS_FOLDER, `${location.name}-${request.viewportWidth}`);

  const figmaPng = await figmaImageBytes(request.figmaImage);
  const pagePng = await screenshotPage(location.filePath, request.viewportWidth);
  const page = decodePng(pagePng);
  const figma = decodePng(figmaPng);
  const comparison = compareImages(page, figma);

  mkdirSync(outputFolder, { recursive: true });
  writeFileSync(path.join(outputFolder, "page.png"), pagePng);
  writeFileSync(path.join(outputFolder, "figma.png"), figmaPng);
  writeFileSync(path.join(outputFolder, "difference.png"), encodePng(comparison.difference));

  const report = fidelityReport(location.name, request.viewportWidth, { page, figma, comparison });
  return `${report}\n  images: ${outputFolder}`;
}

function figmaImageBytes(source: FigmaImageSource): Promise<Uint8Array> {
  if (source.kind === "file") {
    if (!existsSync(source.path)) {
      throw new Error(`The exported image "${source.path}" does not exist.`);
    }
    return Promise.resolve(readFileSync(source.path));
  }
  const token = process.env[TOKEN_VARIABLE];
  if (token === undefined || token === "") {
    throw new Error(
      `Set ${TOKEN_VARIABLE} to a Figma personal access token that can read the file, or export the frame and use --figma-png.`,
    );
  }
  return fetchFigmaImage(source.frame, token);
}

const parsed = parseArguments(process.argv.slice(2));
if (parsed.ok) {
  try {
    console.log(await measureFidelity(parsed.request));
  } catch (thrown) {
    console.error(thrown instanceof Error ? thrown.message : String(thrown));
    process.exitCode = 1;
  }
} else {
  console.error(`${parsed.problem}\n\n${USAGE}`);
  process.exitCode = 1;
}
