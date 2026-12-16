import { parseFigmaLink } from "./figma-link.ts";
import type { FigmaImageSource, ParsedArguments } from "./types/index.ts";

export const USAGE = `Usage:
  pnpm fidelity <fixture or path> --figma <link to the frame> [--width 1440] [--out <folder>]
  pnpm fidelity <fixture or path> --figma-png <exported.png> [--width 1440] [--out <folder>]

<fixture or path>  a folder name in fixtures/, an HTML file, or a folder with an index.html
--figma            "Copy link to selection" of the built frame; needs FIGMA_TOKEN in the environment
--figma-png        a PNG of the frame exported from Figma at 1x, compared without any network call
--width            viewport width of the frame, 1440 when left out
--out              where the three images are written, .m2f/fidelity/<name>-<width> when left out`;

const DEFAULT_VIEWPORT_WIDTH = 1440;
const NARROWEST_VIEWPORT = 320;
const WIDEST_VIEWPORT = 3840;
const OPTIONS_WITH_A_VALUE = ["--figma", "--figma-png", "--width", "--out"];

export function parseArguments(argv: string[]): ParsedArguments {
  const options = new Map<string, string>();
  const positional: string[] = [];

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index] ?? "";
    if (!argument.startsWith("--")) {
      positional.push(argument);
      continue;
    }
    const value = argv[index + 1];
    if (!OPTIONS_WITH_A_VALUE.includes(argument)) {
      return problem(`Unknown option ${argument}.`);
    }
    if (value === undefined || value.startsWith("--")) {
      return problem(`${argument} needs a value.`);
    }
    options.set(argument, value);
    index += 1;
  }

  const [page, ...extraPages] = positional;
  if (page === undefined || extraPages.length > 0) {
    return problem("Name one fixture or one path to a page.");
  }
  const viewportWidth = Number(options.get("--width") ?? DEFAULT_VIEWPORT_WIDTH);
  const isUsableWidth =
    Number.isInteger(viewportWidth) &&
    viewportWidth >= NARROWEST_VIEWPORT &&
    viewportWidth <= WIDEST_VIEWPORT;
  if (!isUsableWidth) {
    return problem(
      `--width must be a whole number from ${NARROWEST_VIEWPORT} to ${WIDEST_VIEWPORT}.`,
    );
  }
  const figmaImage = figmaImageSource(options.get("--figma"), options.get("--figma-png"));
  if (typeof figmaImage === "string") {
    return problem(figmaImage);
  }

  return {
    ok: true,
    request: { page, viewportWidth, figmaImage, outputFolder: options.get("--out") ?? null },
  };
}

function figmaImageSource(
  frameLink: string | undefined,
  pngPath: string | undefined,
): FigmaImageSource | string {
  if ((frameLink === undefined) === (pngPath === undefined)) {
    return "Give either --figma <link> or --figma-png <file>.";
  }
  if (pngPath !== undefined) {
    return { kind: "file", path: pngPath };
  }
  const parsedLink = parseFigmaLink(frameLink ?? "");
  if (parsedLink === null) {
    return 'The --figma link is not a link to a frame. In Figma, select the frame and use "Copy link to selection".';
  }
  return { kind: "link", frame: parsedLink };
}

function problem(message: string): ParsedArguments {
  return { ok: false, problem: message };
}
