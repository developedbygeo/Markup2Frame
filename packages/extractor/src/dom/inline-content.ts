const REPLACED_TAGS = new Set([
  "IMG",
  "SVG",
  "VIDEO",
  "CANVAS",
  "IFRAME",
  "OBJECT",
  "EMBED",
  "INPUT",
  "BUTTON",
  "SELECT",
  "TEXTAREA",
]);

export function isInlineContent(node: Node): boolean {
  if (node instanceof Text) {
    return true;
  }
  if (!(node instanceof Element)) {
    return false;
  }
  if (node.tagName === "BR") {
    return true;
  }
  if (REPLACED_TAGS.has(node.tagName.toUpperCase())) {
    return false;
  }

  const display = getComputedStyle(node).display;
  if (display === "none") {
    return true;
  }
  if (display !== "inline") {
    return false;
  }
  return Array.from(node.childNodes).every(
    (child) => isIgnorableNode(child) || isInlineContent(child),
  );
}

export function isIgnorableNode(node: Node): boolean {
  return !(node instanceof Text) && !(node instanceof Element);
}
