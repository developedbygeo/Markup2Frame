import type { Node } from "@markup2frame/schema/types";
import { describe, expect, it } from "vitest";
import type { FakeFigma, FakeLayer } from "../testing/fake-figma.ts";
import { fakeFigma } from "../testing/fake-figma.ts";
import { font, frame, rect, run, svg, text, treeWith } from "../testing/tree-builders.ts";
import type { BuildOptions, BuildProgress } from "../types/index.ts";
import { buildTree } from "./build-tree.ts";
import { MAX_NODES } from "./count-nodes.ts";

const ASSET_ID = "sha256:2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824";

function options(overrides: Partial<BuildOptions> = {}): BuildOptions {
  return { imageBytesByAssetId: new Map(), onProgress: () => undefined, ...overrides };
}

function build(children: Node[], figma: FakeFigma = fakeFigma(), buildOptions = options()) {
  return buildTree(treeWith(children), figma, buildOptions);
}

function childrenOf(layer: FakeLayer | undefined) {
  return layer?.kind === "frame" ? layer.children : [];
}

describe("buildTree", () => {
  it("builds every node and reports how many", async () => {
    const result = await build([frame({ children: [text(), rect()] }), svg()]);

    expect(result.nodeCount).toBe(5);
    expect(result.roots).toHaveLength(1);
    expect(result.warnings).toEqual([]);
  });

  it("keeps children in order inside their parent", async () => {
    const card = frame({
      name: "card",
      children: [rect({ name: "image" }), text({ name: "title" })],
    });

    const result = await build([card]);

    const [builtCard] = childrenOf(result.roots[0]);
    expect(childrenOf(builtCard?.layer).map((child) => child.layer.spec.name)).toEqual([
      "image",
      "title",
    ]);
  });

  it("loads fonts before it creates any text", async () => {
    const figma = fakeFigma();

    await build([text({ runs: [run({ font: font({ style: "Bold", weight: 700 }) })] })], figma);

    expect(figma.events.indexOf("load Inter Bold")).toBeLessThan(
      figma.events.indexOf("text Hello"),
    );
  });

  it("creates a frame before appending the children it lays out", async () => {
    const figma = fakeFigma();

    await build([frame({ name: "row", children: [rect({ name: "item" })] })], figma);

    expect(figma.events).toEqual([
      "frame Page",
      "frame row",
      "rectangle item",
      "append item to row",
      "append row to Page",
    ]);
  });

  it("places a child of an auto layout frame in its flow", async () => {
    const row = frame({
      layout: {
        mode: "HORIZONTAL",
        gap: 8,
        padding: [0, 0, 0, 0],
        primaryAlign: "MIN",
        counterAlign: "MIN",
      },
      children: [rect({ sizing: { h: "FILL", v: "FIXED" }, layoutGrow: 1 })],
    });

    const result = await build([row]);

    const [builtRow] = childrenOf(result.roots[0]);
    expect(childrenOf(builtRow?.layer)[0]?.placement).toEqual({
      kind: "flow",
      rotation: 0,
      fillsHorizontally: true,
      fillsVertically: false,
      grows: true,
    });
  });

  it("creates one Figma image per asset and uses it in the fill", async () => {
    const figma = fakeFigma();
    const bytes = new Uint8Array([1, 2, 3]);
    const image = rect({ fills: [{ type: "IMAGE", assetId: ASSET_ID, scaleMode: "FILL" }] });

    const result = await build(
      [image],
      figma,
      options({ imageBytesByAssetId: new Map([[ASSET_ID, bytes]]) }),
    );

    const [builtImage] = childrenOf(result.roots[0]);
    expect(figma.createdImages).toEqual([bytes]);
    expect(builtImage?.layer.kind === "rectangle" && builtImage.layer.spec.fills).toEqual([
      { type: "IMAGE", imageHash: "hash-1", scaleMode: "FILL", opacity: 1 },
    ]);
  });

  it("collects warnings about replaced fonts and missing images", async () => {
    const missingFont = font({ family: "Missing Sans" });
    const missingImage = rect({ fills: [{ type: "IMAGE", assetId: ASSET_ID, scaleMode: "FILL" }] });

    const result = await build([text({ runs: [run({ font: missingFont })] }), missingImage]);

    expect(result.warnings.map((warning) => warning.code)).toEqual([
      "FONT_FALLBACK",
      "ASSET_SKIPPED",
    ]);
  });

  it("sanitizes SVG markup before handing it to Figma", async () => {
    const result = await build([
      svg({ markup: '<svg onload="x()"><script>x()</script><rect/></svg>' }),
    ]);

    const [builtSvg] = childrenOf(result.roots[0]);
    expect(builtSvg?.layer.kind === "svg" && builtSvg.layer.spec.markup).toBe("<svg><rect/></svg>");
  });

  it("puts a gray box where Figma cannot read an SVG, and warns", async () => {
    const figma = fakeFigma({ rejectsSvg: true });

    const result = await build([svg({ id: "icon", name: "icon", width: 16, height: 16 })], figma);

    const [placeholder] = childrenOf(result.roots[0]);
    expect(placeholder?.layer).toMatchObject({
      kind: "rectangle",
      spec: { name: "icon", width: 16 },
    });
    expect(result.warnings).toMatchObject([{ code: "UNSUPPORTED_CSS", nodeId: "icon" }]);
  });

  it("pauses and reports progress every 200 nodes, and once more at the end", async () => {
    const figma = fakeFigma();
    const reports: BuildProgress[] = [];
    const manyRects = Array.from({ length: 450 }, () => rect());

    await build(manyRects, figma, options({ onProgress: (progress) => reports.push(progress) }));

    expect(figma.pauseCount).toBe(2);
    expect(reports).toEqual([
      { builtNodes: 200, totalNodes: 451 },
      { builtNodes: 400, totalNodes: 451 },
      { builtNodes: 451, totalNodes: 451 },
    ]);
  });

  it("refuses a design with more nodes than it can build at once", async () => {
    const figma = fakeFigma();
    const tooManyRects = Array.from({ length: MAX_NODES }, () => rect());

    await expect(build(tooManyRects, figma)).rejects.toThrow(/more than the 20000/);
    expect(figma.events).toEqual([]);
  });
});
