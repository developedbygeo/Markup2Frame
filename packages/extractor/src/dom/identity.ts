import type { ExtractionContext, NodeIdentity } from "../types/index.ts";
import { nameForElement } from "./naming.ts";

export function identifyElement(element: Element, context: ExtractionContext): NodeIdentity {
  const tag = element.tagName.toLowerCase();
  const classes = Array.from(element.classList);
  const name = nameForElement({
    ariaLabel: element.getAttribute("aria-label") ?? element.getAttribute("alt"),
    id: element.id,
    classes,
    tag,
  });

  return {
    id: context.nextNodeId(),
    name,
    source: classes.length === 0 ? { tag } : { tag, classes },
  };
}
