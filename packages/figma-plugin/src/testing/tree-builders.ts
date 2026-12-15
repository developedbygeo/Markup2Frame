import type {
  DesignTree,
  FrameNode,
  Node,
  RectNode,
  SvgNode,
  TextNode,
  TextRun,
} from "@markup2frame/schema/types";
import { NO_VARIABLES } from "../build/variables/variable-lookup.ts";
import type { BuildContext, BuildWarning, RequestedFont, VariableLookup } from "../types/index.ts";

let nextNodeNumber = 1;

function nextId(): string {
  nextNodeNumber += 1;
  return `n${nextNodeNumber}`;
}

function box() {
  return { id: nextId(), x: 0, y: 0, width: 100, height: 40 };
}

export const WHITE = { r: 1, g: 1, b: 1, a: 1 };

export function frame(overrides: Partial<FrameNode> = {}): FrameNode {
  return { ...box(), type: "FRAME", name: "frame", fills: [], children: [], ...overrides };
}

export function rect(overrides: Partial<RectNode> = {}): RectNode {
  return { ...box(), type: "RECT", name: "rect", fills: [], ...overrides };
}

export function svg(overrides: Partial<SvgNode> = {}): SvgNode {
  return { ...box(), type: "SVG", name: "svg", markup: "<svg></svg>", ...overrides };
}

export function font(overrides: Partial<RequestedFont> = {}): RequestedFont {
  return { family: "Inter", style: "Regular", weight: 400, fallbacks: [], ...overrides };
}

export function run(overrides: Partial<TextRun> = {}): TextRun {
  return {
    start: 0,
    end: 5,
    font: font(),
    size: 16,
    lineHeight: { unit: "PIXELS", value: 24 },
    letterSpacing: { unit: "PIXELS", value: 0 },
    fills: [{ type: "SOLID", color: WHITE }],
    ...overrides,
  };
}

export function text(overrides: Partial<TextNode> = {}): TextNode {
  return {
    ...box(),
    type: "TEXT",
    name: "Hello",
    characters: "Hello",
    autoResize: "WIDTH_AND_HEIGHT",
    align: "LEFT",
    runs: [run()],
    ...overrides,
  };
}

export function treeWith(children: Node[]): DesignTree {
  const root = {
    ...frame({ name: "Page", children }),
    viewport: { width: 1440, height: 900, dpr: 1 as const },
  };
  return {
    version: "0.1.0",
    source: { kind: "html", capturedAt: "2026-12-13T09:00:00Z" },
    roots: [root],
    assets: {},
    fonts: [],
    warnings: [],
  };
}

export interface TestContext extends BuildContext {
  warnings: BuildWarning[];
}

export function buildContext(
  imageHashes: Record<string, string> = {},
  variables: VariableLookup = NO_VARIABLES,
): TestContext {
  const warnings: BuildWarning[] = [];
  return {
    warnings,
    variables,
    imageHashByAssetId: new Map(Object.entries(imageHashes)),
    resolveFont: (requested) => ({ family: requested.family, style: requested.style }),
    warn: (warning) => warnings.push(warning),
  };
}
