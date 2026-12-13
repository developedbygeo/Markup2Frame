import type { DesignTree, FrameNode, Node, SvgNode } from "@markup2frame/schema/types";
import { planFonts } from "../fonts/font-plan.ts";
import type {
  BuildContext,
  BuildOptions,
  BuildResult,
  BuildWarning,
  FigmaApi,
} from "../types/index.ts";
import { countNodes, MAX_NODES } from "./count-nodes.ts";
import { toFrameSpec } from "./frame-spec.ts";
import { placeChild } from "./placement.ts";
import { sanitizeSvg } from "./sanitize-svg.ts";
import { toLayerSpec, toShapeSpec } from "./shape-spec.ts";
import { toTextSpec } from "./text-spec.ts";

const NODES_BETWEEN_PAUSES = 200;
const PLACEHOLDER_GRAY: Paint = { type: "SOLID", color: { r: 0.85, g: 0.85, b: 0.85 } };

interface BuildRun<Layer> {
  api: FigmaApi<Layer>;
  context: BuildContext;
  options: BuildOptions;
  totalNodes: number;
  builtNodes: number;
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

  const run: BuildRun<Layer> = {
    api,
    options,
    totalNodes,
    builtNodes: 0,
    context: {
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

  return { roots, nodeCount: run.builtNodes, warnings };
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

  switch (node.type) {
    case "FRAME":
      return buildFrame(node, run);
    case "TEXT":
      return run.api.createText(toTextSpec(node, run.context));
    case "RECT":
      return run.api.createRectangle(toShapeSpec(node, run.context));
    case "SVG":
      return buildSvg(node, run);
  }
}

async function buildFrame<Layer>(node: FrameNode, run: BuildRun<Layer>): Promise<Layer> {
  const spec = toFrameSpec(node, run.context);
  const frame = run.api.createFrame(spec);

  for (const child of node.children) {
    const childLayer = await buildNode(child, run);
    run.api.appendChild(frame, childLayer, placeChild(child, spec.autoLayout !== null));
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
    });
  }
}
