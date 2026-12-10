type Overrides = Record<string, unknown>;

const WHITE = { r: 1, g: 1, b: 1, a: 1 };
const BLUE = { r: 0.13, g: 0.4, b: 0.95, a: 1 };

export function solidPaint(color: unknown = WHITE) {
  return { type: "SOLID", color };
}

export function textRun(overrides: Overrides = {}) {
  return {
    start: 0,
    end: 11,
    size: 15,
    font: { family: "Inter", style: "Semi Bold", weight: 600, fallbacks: ["system-ui"] },
    lineHeight: { unit: "PIXELS", value: 20 },
    letterSpacing: { unit: "PIXELS", value: 0 },
    fills: [solidPaint()],
    ...overrides,
  };
}

export function labelNode(overrides: Overrides = {}) {
  return {
    id: "n3",
    type: "TEXT",
    name: "Get started",
    x: 20,
    y: 12,
    width: 80,
    height: 20,
    characters: "Get started",
    autoResize: "WIDTH_AND_HEIGHT",
    align: "LEFT",
    runs: [textRun()],
    ...overrides,
  };
}

export function buttonNode(overrides: Overrides = {}) {
  return {
    id: "n2",
    type: "FRAME",
    name: "button.primary",
    x: 40,
    y: 40,
    width: 120,
    height: 44,
    fills: [solidPaint(BLUE)],
    radius: [8, 8, 8, 8],
    layout: {
      mode: "HORIZONTAL",
      gap: 8,
      padding: [12, 20, 12, 20],
      primaryAlign: "CENTER",
      counterAlign: "CENTER",
    },
    sizing: { h: "HUG", v: "HUG" },
    children: [labelNode()],
    ...overrides,
  };
}

export function rootFrame(overrides: Overrides = {}) {
  return {
    id: "n1",
    type: "FRAME",
    name: "Desktop – 1440",
    x: 0,
    y: 0,
    width: 1440,
    height: 900,
    viewport: { width: 1440, height: 900, dpr: 1 },
    fills: [solidPaint()],
    children: [buttonNode()],
    ...overrides,
  };
}

export function designTree(overrides: Overrides = {}) {
  return {
    version: "0.1.0",
    source: { kind: "html", capturedAt: "2026-12-07T09:30:00Z" },
    roots: [rootFrame()],
    assets: {},
    fonts: [{ family: "Inter", style: "Semi Bold", weight: 600, usedBy: 1 }],
    warnings: [],
    ...overrides,
  };
}

export function treeWithButton(button: unknown) {
  return designTree({ roots: [rootFrame({ children: [button] })] });
}
