import { classifySpecifiedSize } from "../layout/specified-size.ts";
import type { SpecifiedSizes } from "../types/index.ts";

export function readDeclaredValue(element: Element, property: string): string | null {
  if (!("computedStyleMap" in element)) {
    return null;
  }
  const declaredValue = element.computedStyleMap().get(property);
  return declaredValue === undefined ? null : declaredValue.toString();
}

export function readSpecifiedSizes(element: Element): SpecifiedSizes {
  return {
    width: classifySpecifiedSize(readDeclaredValue(element, "width")),
    height: classifySpecifiedSize(readDeclaredValue(element, "height")),
  };
}
