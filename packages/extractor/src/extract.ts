import type { Paint, RootFrame } from "@markup2frame/schema/types";
import { SCHEMA_VERSION } from "@markup2frame/schema/version";
import { readRootVariables } from "./dom/custom-properties.ts";
import { materializePseudoElements } from "./dom/pseudo-elements.ts";
import { readBackgroundStyle } from "./dom/read-styles.ts";
import { neutralizeRotations } from "./dom/rotations.ts";
import { walkChildrenInPaintOrder } from "./dom/walk.ts";
import { createExtractionContext } from "./extraction-context.ts";
import { settle } from "./settle.ts";
import { mapBackground } from "./styles/background.ts";
import type {
  ExtractionContext,
  ExtractionOptions,
  ExtractionResult,
  PageBox,
} from "./types/index.ts";

const SETTLE_TIMEOUT_IN_MILLISECONDS = 10_000;
const TIMEOUT_MESSAGE = "The page did not finish loading within 10 seconds.";

const DEFAULT_OPTIONS: ExtractionOptions = { smartLayout: false };

export async function extract(options: Partial<ExtractionOptions> = {}): Promise<ExtractionResult> {
  if (window.devicePixelRatio !== 1) {
    throw new Error(
      `The page must be rendered at device scale factor 1, but it is ${window.devicePixelRatio}.`,
    );
  }

  const context = createExtractionContext({ ...DEFAULT_OPTIONS, ...options });
  const settleOutcome = await settle(SETTLE_TIMEOUT_IN_MILLISECONDS);
  if (settleOutcome.timedOut) {
    context.warnings.push({ code: "TIMEOUT_PARTIAL", message: TIMEOUT_MESSAGE });
  }
  const variables = readRootVariables();
  materializePseudoElements(context);
  neutralizeRotations(context);

  return {
    tree: {
      version: SCHEMA_VERSION,
      source: { kind: "html", name: document.title, capturedAt: new Date().toISOString() },
      roots: [buildRootFrame(context)],
      assets: {},
      fonts: context.fonts,
      warnings: context.warnings,
      variables: variables.length === 0 ? undefined : variables,
    },
    pendingImages: context.pendingImages,
  };
}

function buildRootFrame(context: ExtractionContext): RootFrame {
  const page = document.documentElement;
  const pageBox: PageBox = {
    x: 0,
    y: 0,
    width: Math.max(page.scrollWidth, window.innerWidth),
    height: Math.max(page.scrollHeight, window.innerHeight),
  };
  const id = context.nextNodeId();

  return {
    id,
    type: "FRAME",
    name: document.title || "Page",
    ...pageBox,
    viewport: { width: window.innerWidth, height: window.innerHeight, dpr: 1 },
    fills: readPageBackground(pageBox, id, context),
    clipsContent: true,
    children: walkChildrenInPaintOrder(document.body, pageBox, context),
  };
}

function readPageBackground(pageBox: PageBox, rootId: string, context: ExtractionContext): Paint[] {
  const elementsThatPaintTheCanvas = [document.documentElement, document.body];

  for (const element of elementsThatPaintTheCanvas) {
    const style = readBackgroundStyle(getComputedStyle(element));
    const background = mapBackground(style, pageBox, context.registerImage);
    if (background.value.length > 0) {
      context.warnUnsupported(rootId, background.unsupported);
      return background.value;
    }
  }
  return [];
}
