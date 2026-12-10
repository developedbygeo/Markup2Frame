import type { ExtractionContext, PseudoElementCopy, PseudoElementName } from "../types/index.ts";
import { parsePseudoContent } from "./pseudo-content.ts";

export const PSEUDO_ELEMENT_ATTRIBUTE = "data-m2f-pseudo";

const PSEUDO_ELEMENT_NAMES: PseudoElementName[] = ["::before", "::after"];
const HIDE_ATTRIBUTE_BY_NAME: Record<PseudoElementName, string> = {
  "::before": "data-m2f-hide-before",
  "::after": "data-m2f-hide-after",
};
const HIDE_ORIGINALS_CSS = `
  [data-m2f-hide-before]::before,
  [data-m2f-hide-after]::after {
    content: none !important;
  }
`;

export function materializePseudoElements(context: ExtractionContext): void {
  const copies = Array.from(document.body.querySelectorAll("*")).flatMap((host) =>
    PSEUDO_ELEMENT_NAMES.flatMap((name) => planCopy(host, name, context)),
  );
  if (copies.length === 0) {
    return;
  }

  for (const copy of copies) {
    insertCopy(copy);
  }
  const style = document.createElement("style");
  style.textContent = HIDE_ORIGINALS_CSS;
  document.head.append(style);
}

function planCopy(
  host: Element,
  name: PseudoElementName,
  context: ExtractionContext,
): PseudoElementCopy[] {
  const style = getComputedStyle(host, name);
  const content = parsePseudoContent(style.content);
  if (content.kind === "none" || style.display === "none") {
    return [];
  }
  if (content.kind === "unsupported") {
    context.warnings.push({
      code: "UNSUPPORTED_CSS",
      message: `content: ${style.content} on ${name} of <${host.tagName.toLowerCase()}>`,
    });
    return [];
  }

  const declarations = Array.from(style)
    .filter((property) => property !== "content")
    .map((property): [string, string] => [property, style.getPropertyValue(property)]);
  return [{ host, name, text: content.text, declarations }];
}

function insertCopy(copy: PseudoElementCopy): void {
  const element = document.createElement("span");
  element.setAttribute(PSEUDO_ELEMENT_ATTRIBUTE, copy.name);
  element.textContent = copy.text;
  for (const [property, value] of copy.declarations) {
    element.style.setProperty(property, value);
  }

  if (copy.name === "::before") {
    copy.host.prepend(element);
  } else {
    copy.host.append(element);
  }
  copy.host.setAttribute(HIDE_ATTRIBUTE_BY_NAME[copy.name], "");
}
