import type { PageBox } from "../types/index.ts";

export function toPageBox(rect: DOMRect): PageBox {
  return {
    x: rect.x + window.scrollX,
    y: rect.y + window.scrollY,
    width: rect.width,
    height: rect.height,
  };
}

export function pageBoxOf(element: Element): PageBox {
  return toPageBox(element.getBoundingClientRect());
}
