import type { DesignTree, FrameNode, Node, SvgNode } from "@markup2frame/schema/types";
import { planFonts } from "../fonts/font-plan.ts";
import type {
  BuildContext,
  BuildOptions,
  BuildResult,
  BuildWarning,
  FigmaApi,
  RepeatPlan,
  VariableLookup,
} from "../types/index.ts";
import { findRepeatedFrames, NO_REPEATS } from "./components/find-repeats.ts";
import { BuildFailure } from "./build-failure.ts";
import { overridesFor } from "./components/instance-overrides.ts";
import { countNodes, countWithDescendants, MAX_NODES } from "./count-nodes.ts";
import { toFrameSpec } from "./frame-spec.ts";
import { placeChild } from "./placement.ts";
import { sanitizeSvg } from "./sanitize-svg.ts";
import { toFigmaPaints } from "./paints.ts";
import { toLayerSpec, toShapeSpec } from "./shape-spec.ts";
import { toTextSpec } from "./text-spec.ts";
import { createVariableLookup, NO_VARIABLES } from "./variables/variable-lookup.ts";
import { toVariableSpec } from "./variables/variable-spec.ts";

const NODES_BETWEEN_PAUSES = 200;
const PLACEHOLDER_GRAY: Paint = { type: "SOLID", color: { r: 0.85, g: 0.85, b: 0.85 } };

interface BuiltComponent<Layer> {
  layer: Layer;
  source: FrameNode;
}

interface BuildRun<Layer> {
  api: FigmaApi<Layer>;
  context: BuildContext;
  options: BuildOptions;
  totalNodes: number;
  builtNodes: number;
  repeats: RepeatPlan;
  componentsByGroupKey: Map<string, BuiltComponent<Layer>>;
}

interface CreatedVariables {
  lookup: VariableLookup;
  count: number;
}

export async function buildTree<Layer>(
  tree: DesignTree,
  api: FigmaApi<Layer>,
  options: BuildOptions,
): Promise<BuildResult<Layer>> {
  const totalNodes = countNodes(tree);
  if (totalNodes > MAX_NODES) {
    throw new Error(
      `This design has ${totalNodes} layers, more than the ${MAX_NODES} the plugin builds at once. Split the page into smaller parts.`,
    );
  }

  const warnings: BuildWarning[] = [];
  const fontPlan = planFonts(tree, await api.listFonts());
  warnings.push(...fontPlan.warnings);
  await Promise.all(fontPlan.fontsToLoad.map((font) => api.loadFont(font)));

  const variables = await createVariables(tree, api, options);
  const run: BuildRun<Layer> = {
    api,
    options,
    totalNodes,
    builtNodes: 0,
    repeats: options.preferences.createsComponents ? findRepeatedFrames(tree) : NO_REPEATS,
    componentsByGroupKey: new Map(),
    context: {
      variables: variables.lookup,
      imageHashByAssetId: createImages(api, options),
      resolveFont: fontPlan.resolve,
      warn: (warning) => warnings.push(warning),
    },
  };

  const roots: Layer[] = [];
  for (const root of tree.roots) {
    roots.push(await buildNode(root, run));
  }
  options.onProgress({ builtNodes: run.builtNodes, totalNodes });

  return {
    roots,
    components: [...run.componentsByGroupKey.values()].map((component) => component.layer),
    variableCount: variables.count,
    nodeCount: run.builtNodes,
    warnings,
  };
}

async function createVariables<Layer>(
  tree: DesignTree,
  api: FigmaApi<Layer>,
  options: BuildOptions,
): Promise<CreatedVariables> {
  const variables = tree.variables ?? [];
  if (!options.preferences.createsVariables || variables.length === 0) {
    return { lookup: NO_VARIABLES, count: 0 };
  }
  const variableIds = await api.createVariables(variables.map(toVariableSpec));
  return { lookup: createVariableLookup(variables, variableIds), count: variableIds.length };
}

function createImages<Layer>(api: FigmaApi<Layer>, options: BuildOptions): Map<string, string> {
  const imageHashByAssetId = new Map<string, string>();
  for (const [assetId, bytes] of options.imageBytesByAssetId) {
    imageHashByAssetId.set(assetId, api.createImage(bytes));
  }
  return imageHashByAssetId;
}

async function buildNode<Layer>(node: Node, run: BuildRun<Layer>): Promise<Layer> {
  run.builtNodes += 1;
  if (run.builtNodes % NODES_BETWEEN_PAUSES === 0) {
    run.options.onProgress({ builtNodes: run.builtNodes, totalNodes: run.totalNodes });
    await run.api.pause();
  }

  try {
    return await buildLayer(node, run);
  } catch (thrown) {
    throw thrown instanceof BuildFailure ? thrown : new BuildFailure(node, thrown);
  }
}

function buildLayer<Layer>(node: Node, run: BuildRun<Layer>): Layer | Promise<Layer> {
  switch (node.type) {
    case "FRAME":
      return buildFrameOrInstance(node, run);
    case "TEXT":
      return run.api.createText(toTextSpec(node, run.context));
    case "RECT":
      return run.api.createRectangle(toShapeSpec(node, run.context));
    case "SVG":
      return buildSvg(node, run);
  }
}

async function buildFrameOrInstance<Layer>(node: FrameNode, run: BuildRun<Layer>): Promise<Layer> {
  const groupKey = run.repeats.groupKeyByNodeId.get(node.id);
  if (groupKey === undefined) {
    return buildFrame(node, run);
  }

  let component = run.componentsByGroupKey.get(groupKey);
  if (component === undefined) {
    component = { layer: run.api.createComponent(await buildFrame(node, run)), source: node };
    run.componentsByGroupKey.set(groupKey, component);
  } else {
    run.builtNodes += countWithDescendants(node) - 1;
  }

  const instance = run.api.createInstance(component.layer);
  for (const override of overridesFor(component.source, node)) {
    if (override.kind === "text") {
      run.api.overrideText(instance, override.path, toTextSpec(override.node, run.context));
    } else {
      const fills = toFigmaPaints(override.node.fills, override.node.id, run.context);
      run.api.overrideFills(instance, override.path, fills);
    }
  }
  return instance;
}

async function buildFrame<Layer>(node: FrameNode, run: BuildRun<Layer>): Promise<Layer> {
  const spec = toFrameSpec(node, run.context);
  const frame = run.api.createFrame(spec);

  for (const child of node.children) {
    const childLayer = await buildNode(child, run);
    run.api.appendChild(frame, childLayer, placeChild(child, spec.autoLayout));
  }
  return frame;
}

function buildSvg<Layer>(node: SvgNode, run: BuildRun<Layer>): Layer {
  const layerSpec = toLayerSpec(node);
  try {
    return run.api.createSvg({ ...layerSpec, markup: sanitizeSvg(node.markup) });
  } catch {
    run.context.warn({
      code: "UNSUPPORTED_CSS",
      message: "Figma could not read this SVG, so a gray box was used in its place.",
      nodeId: node.id,
    });
    return run.api.createRectangle({
      ...layerSpec,
      fills: [PLACEHOLDER_GRAY],
      stroke: null,
      corners: null,
      numberBindings: [],
    });
  }
}
