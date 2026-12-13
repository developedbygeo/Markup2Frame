const ELEMENTS_WITH_CONTENT_TO_REMOVE = /<(script|foreignObject)\b[\s\S]*?<\/\1\s*>/gi;
const SELF_CLOSING_ELEMENTS_TO_REMOVE = /<(script|foreignObject)\b[^>]*\/>/gi;
const EVENT_HANDLER_ATTRIBUTES = /\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi;
const LINK_ATTRIBUTES = /\s(?:xlink:)?href\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi;
const SCRIPT_URLS = /(["'(])\s*javascript:[^"')]*/gi;

export function sanitizeSvg(markup: string): string {
  return markup
    .replace(ELEMENTS_WITH_CONTENT_TO_REMOVE, "")
    .replace(SELF_CLOSING_ELEMENTS_TO_REMOVE, "")
    .replace(EVENT_HANDLER_ATTRIBUTES, "")
    .replace(LINK_ATTRIBUTES, (attribute: string, quotedTarget: string) =>
      pointsInsideDocument(quotedTarget) ? attribute : "",
    )
    .replace(SCRIPT_URLS, "$1");
}

function pointsInsideDocument(quotedTarget: string): boolean {
  const target = quotedTarget.replace(/^["']|["']$/g, "").trim();
  return target.startsWith("#") || /^data:image\/(png|jpeg|gif);/i.test(target);
}
