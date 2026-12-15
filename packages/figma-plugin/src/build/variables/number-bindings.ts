import type { FrameNode, RectNode } from "@markup2frame/schema/types";
import type { NumberBinding, NumberPurpose, VariableLookup } from "../../types/index.ts";

interface BindableNumber {
  field: NumberBinding["field"];
  value: number;
  purpose: NumberPurpose;
}

export function bindNumbers(
  node: FrameNode | RectNode,
  variables: VariableLookup,
): NumberBinding[] {
  const bindableNumbers = [
    ...cornerNumbers(node),
    ...(node.type === "FRAME" ? layoutNumbers(node) : []),
  ];

  return bindableNumbers.flatMap(({ field, value, purpose }) => {
    const variableId = variables.numberVariableId(value, purpose);
    return variableId === null ? [] : [{ field, variableId }];
  });
}

function cornerNumbers(node: FrameNode | RectNode): BindableNumber[] {
  if (node.radius === undefined) {
    return [];
  }
  const [topLeft, topRight, bottomRight, bottomLeft] = node.radius;
  return [
    { field: "topLeftRadius", value: topLeft, purpose: "RADIUS" },
    { field: "topRightRadius", value: topRight, purpose: "RADIUS" },
    { field: "bottomRightRadius", value: bottomRight, purpose: "RADIUS" },
    { field: "bottomLeftRadius", value: bottomLeft, purpose: "RADIUS" },
  ];
}

function layoutNumbers(node: FrameNode): BindableNumber[] {
  const layout = node.layout;
  if (layout === undefined) {
    return [];
  }
  const [paddingTop, paddingRight, paddingBottom, paddingLeft] = layout.padding;
  const paddings: BindableNumber[] = [
    { field: "paddingTop", value: paddingTop, purpose: "SPACING" },
    { field: "paddingRight", value: paddingRight, purpose: "SPACING" },
    { field: "paddingBottom", value: paddingBottom, purpose: "SPACING" },
    { field: "paddingLeft", value: paddingLeft, purpose: "SPACING" },
  ];

  if (layout.mode === "GRID") {
    return [
      ...paddings,
      { field: "gridColumnGap", value: layout.gap, purpose: "SPACING" },
      { field: "gridRowGap", value: layout.counterGap ?? layout.gap, purpose: "SPACING" },
    ];
  }
  const gaps: BindableNumber[] =
    layout.primaryAlign === "SPACE_BETWEEN"
      ? []
      : [{ field: "itemSpacing", value: layout.gap, purpose: "SPACING" }];
  if (layout.wrap === true && layout.counterGap !== undefined) {
    gaps.push({ field: "counterAxisSpacing", value: layout.counterGap, purpose: "SPACING" });
  }
  return [...paddings, ...gaps];
}
