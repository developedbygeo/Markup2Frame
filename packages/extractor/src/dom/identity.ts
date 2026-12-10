import type { ExtractionContext, NodeIdentity } from "../types/index.ts";
import { nameForElement } from "./naming.ts";
import { PSEUDO_ELEMENT_ATTRIBUTE } from "./pseudo-elements.ts";

export function identifyElement(element: Element, context: ExtractionContext): NodeIdentity {
  const id = context.nextNodeId();
  const pseudoElementName = element.getAttribute(PSEUDO_ELEMENT_ATTRIBUTE);
  if (pseudoElementName !== null) {
    return { id, name: pseudoElementName, source: { tag: pseudoElementName } };
  }

  const tag = element.tagName.toLowerCase();
  const classes = Array.from(element.classList);
  const name = nameForElement({
    ariaLabel: element.getAttribute("aria-label") ?? element.getAttribute("alt"),
    id: element.id,
    classes,
    tag,
  });
  return { id, name, source: classes.length === 0 ? { tag } : { tag, classes } };
}
