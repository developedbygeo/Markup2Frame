import type {
  ChildPlacement,
  FigmaApi,
  FrameSpec,
  LayerPath,
  RectangleSpec,
  SvgSpec,
  TextSpec,
  VariableSpec,
} from "../types/index.ts";

export type FakeOverride =
  | { kind: "text"; path: LayerPath; spec: TextSpec }
  | { kind: "fills"; path: LayerPath; fills: Paint[] };

export type FakeLayer =
  | { kind: "frame"; spec: FrameSpec; children: FakeChild[] }
  | { kind: "component"; spec: FrameSpec; children: FakeChild[] }
  | { kind: "instance"; spec: FrameSpec; component: FakeLayer; overrides: FakeOverride[] }
  | { kind: "rectangle"; spec: RectangleSpec }
  | { kind: "text"; spec: TextSpec }
  | { kind: "svg"; spec: SvgSpec };

export interface FakeChild {
  layer: FakeLayer;
  placement: ChildPlacement;
}

export interface FakeFigma extends FigmaApi<FakeLayer> {
  loadedFonts: FontName[];
  createdImages: Uint8Array[];
  createdVariables: VariableSpec[];
  pauseCount: number;
  events: string[];
}

interface FakeFigmaOptions {
  availableFonts?: FontName[];
  rejectsSvg?: boolean;
}

export const INTER_FONTS: FontName[] = [
  { family: "Inter", style: "Regular" },
  { family: "Inter", style: "Italic" },
  { family: "Inter", style: "Medium" },
  { family: "Inter", style: "Semi Bold" },
  { family: "Inter", style: "Bold" },
  { family: "Inter", style: "Bold Italic" },
];

export function fakeFigma(options: FakeFigmaOptions = {}): FakeFigma {
  const fake: FakeFigma = {
    loadedFonts: [],
    createdImages: [],
    createdVariables: [],
    pauseCount: 0,
    events: [],
    listFonts: () => Promise.resolve(options.availableFonts ?? INTER_FONTS),
    loadFont: (font) => {
      fake.loadedFonts.push(font);
      fake.events.push(`load ${font.family} ${font.style}`);
      return Promise.resolve();
    },
    createImage: (bytes) => {
      fake.createdImages.push(bytes);
      return `hash-${fake.createdImages.length}`;
    },
    createFrame: (spec) => {
      fake.events.push(`frame ${spec.name}`);
      return { kind: "frame", spec, children: [] };
    },
    createRectangle: (spec) => {
      fake.events.push(`rectangle ${spec.name}`);
      return { kind: "rectangle", spec };
    },
    createText: (spec) => {
      fake.events.push(`text ${spec.name}`);
      return { kind: "text", spec };
    },
    createSvg: (spec) => {
      if (options.rejectsSvg === true) {
        throw new Error("Figma could not parse the SVG");
      }
      fake.events.push(`svg ${spec.name}`);
      return { kind: "svg", spec };
    },
    appendChild: (parent, child, placement) => {
      if (parent.kind !== "frame") {
        throw new Error("Only frames can have children");
      }
      parent.children.push({ layer: child, placement });
      fake.events.push(`append ${child.spec.name} to ${parent.spec.name}`);
    },
    createVariables: (variables) => {
      fake.createdVariables.push(...variables);
      return Promise.resolve(variables.map((variable) => `variable:${variable.name}`));
    },
    createComponent: (frame) => {
      if (frame.kind !== "frame") {
        throw new Error("Only frames can become components");
      }
      fake.events.push(`component ${frame.spec.name}`);
      return { kind: "component", spec: frame.spec, children: frame.children };
    },
    createInstance: (component) => {
      if (component.kind !== "component") {
        throw new Error("Only components have instances");
      }
      fake.events.push(`instance ${component.spec.name}`);
      return { kind: "instance", spec: component.spec, component, overrides: [] };
    },
    overrideText: (instance, path, spec) => {
      if (instance.kind === "instance") {
        instance.overrides.push({ kind: "text", path, spec });
      }
    },
    overrideFills: (instance, path, fills) => {
      if (instance.kind === "instance") {
        instance.overrides.push({ kind: "fills", path, fills });
      }
    },
    pause: () => {
      fake.pauseCount += 1;
      return Promise.resolve();
    },
  };
  return fake;
}
