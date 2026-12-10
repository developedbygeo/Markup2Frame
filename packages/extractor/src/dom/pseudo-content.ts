import type { PseudoContent } from "../types/index.ts";

const QUOTED_STRINGS = /^(?:\s*(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'))+\s*$/s;
const EACH_QUOTED_STRING = /"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'/gs;
const ESCAPED_CHARACTER = /\\(.)/gs;

export function parsePseudoContent(cssContent: string): PseudoContent {
  const content = cssContent.trim();
  if (content === "none" || content === "normal" || content === "") {
    return { kind: "none" };
  }
  if (!QUOTED_STRINGS.test(content)) {
    return { kind: "unsupported" };
  }

  let text = "";
  for (const match of content.matchAll(EACH_QUOTED_STRING)) {
    const quotedText = match[1] ?? match[2] ?? "";
    text += quotedText.replace(ESCAPED_CHARACTER, "$1");
  }
  return { kind: "text", text };
}
