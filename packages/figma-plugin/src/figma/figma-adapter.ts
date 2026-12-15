import type { ChildPlacement, FigmaAdapter } from "../types/index.ts";
import { applyAutoLayout, applyLayer, applyShape, resizeTo } from "./apply-layer.ts";
import { applyCharacters, applyText } from "./apply-text.ts";
import type { VariablesById } from "./apply-variables.ts";
import { bindNumbers, createOrUpdateVariables } from "./apply-variables.ts";
import { layerAt } from "./instance-layers.ts";

export function createFigmaAdapter(): FigmaAdapter {
  const createdNodes: SceneNode[] = [];
  const variablesById: VariablesById = new Map();
  const remember = <Created extends SceneNode>(node: Created): Created => {
    createdNodes.push(node);
    return node;
  };

  return {
    createdNodes,
    listFonts: async () => {
      const fonts = await figma.listAvailableFontsAsync();
      return fonts.map((font) => font.fontName);
    },
    loadFont: (font) => figma.loadFontAsync(font),
    createImage: (bytes) => figma.createImage(bytes).hash,
    createFrame: (spec) => {
      const frame = remember(figma.createFrame());
      applyShape(frame, spec);
      frame.clipsContent = spec.clipsContent;
      if (spec.autoLayout !== null) {
        applyAutoLayout(frame, spec.autoLayout);
      }
      resizeTo(frame, spec.width, spec.height);
      bindNumbers(frame, spec.numberBindings, variablesById);
      return frame;
    },
    createRectangle: (spec) => {
      const rectangle = remember(figma.createRectangle());
      applyShape(rectangle, spec);
      resizeTo(rectangle, spec.width, spec.height);
      bindNumbers(rectangle, spec.numberBindings, variablesById);
      return rectangle;
    },
    createText: (spec) => {
      const text = remember(figma.createText());
      applyText(text, spec);
      return text;
    },
    createSvg: (spec) => {
      const drawing = remember(figma.createNodeFromSvg(spec.markup));
      applyLayer(drawing, spec);
      resizeTo(drawing, spec.width, spec.height);
      return drawing;
    },
    appendChild: (parent, child, placement) => {
      if (parent.type !== "FRAME") {
        throw new Error(`A ${parent.type} layer cannot contain other layers.`);
      }
      if (placement.kind === "grid") {
        parent.appendChildAt(child, placement.row, placement.column);
      } else {
        parent.appendChild(child);
      }
      place(child, placement);
    },
    createVariables: (variables) => createOrUpdateVariables(variables, variablesById),
    createComponent: (frame) => remember(figma.createComponentFromNode(frame)),
    createInstance: (component) => {
      if (component.type !== "COMPONENT") {
        throw new Error(`A ${component.type} layer has no instances.`);
      }
      return remember(component.createInstance());
    },
    overrideText: (instance, path, spec) => {
      const layer = layerAt(instance, path);
      if (layer?.type === "TEXT") {
        applyCharacters(layer, spec);
      }
    },
    overrideFills: (instance, path, fills) => {
      const layer = layerAt(instance, path);
      if (layer !== null && "fills" in layer) {
        layer.fills = fills;
      }
    },
    pause: () =>
      new Promise((resolve) => {
        setTimeout(resolve, 0);
      }),
  };
}

function place(child: SceneNode, placement: ChildPlacement): void {
  if (!("layoutPositioning" in child)) {
    return;
  }

  if (placement.kind === "absolute") {
    if (placement.isInsideAutoLayout) {
      child.layoutPositioning = "ABSOLUTE";
    }
    if (placement.transform === null) {
      child.x = placement.x;
      child.y = placement.y;
    } else {
      child.relativeTransform = placement.transform;
    }
    return;
  }

  if (placement.rotation !== 0) {
    child.rotation = placement.rotation;
  }
  if (placement.kind === "grid") {
    child.gridRowSpan = placement.rowSpan;
    child.gridColumnSpan = placement.columnSpan;
    child.gridChildHorizontalAlign = placement.horizontalAlign;
    child.gridChildVerticalAlign = placement.verticalAlign;
  }
  if (placement.fillsHorizontally) {
    child.layoutSizingHorizontal = "FILL";
  }
  if (placement.fillsVertically) {
    child.layoutSizingVertical = "FILL";
  }
  if (placement.kind === "flow" && placement.grows) {
    child.layoutGrow = 1;
  }
}
