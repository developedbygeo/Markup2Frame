import type { RGBA, Variable } from "@markup2frame/schema/types";
import { parseColor } from "../styles/color.ts";
import { parsePixels } from "../styles/css-values.ts";
import { declaresOnRoot, toVariable } from "../styles/custom-property.ts";

const DEFAULT_ROOT_FONT_SIZE = 16;

export function readRootVariables(): Variable[] {
  const rootStyle = getComputedStyle(document.documentElement);
  const rootFontSize = parsePixels(rootStyle.fontSize) ?? DEFAULT_ROOT_FONT_SIZE;
  const colorProbe = document.createElement("span");
  document.body.append(colorProbe);

  const resolveColor = (cssValue: string): RGBA | null => {
    colorProbe.style.color = "";
    colorProbe.style.color = cssValue;
    return colorProbe.style.color === "" ? null : parseColor(getComputedStyle(colorProbe).color);
  };
  const variables = namesDeclaredOnRoot().flatMap((name) => {
    const variable = toVariable(name, rootStyle.getPropertyValue(name), rootFontSize, resolveColor);
    return variable === null ? [] : [variable];
  });

  colorProbe.remove();
  return variables;
}

function namesDeclaredOnRoot(): string[] {
  const names = new Set<string>();
  for (const styleSheet of document.styleSheets) {
    collectFromRules(readableRulesOf(styleSheet), names);
  }
  collectCustomProperties(document.documentElement.style, names);
  return [...names];
}

function readableRulesOf(styleSheet: CSSStyleSheet): CSSRule[] {
  try {
    return Array.from(styleSheet.cssRules);
  } catch {
    return [];
  }
}

function collectFromRules(rules: CSSRule[], names: Set<string>): void {
  for (const rule of rules) {
    if (rule instanceof CSSStyleRule && declaresOnRoot(rule.selectorText)) {
      collectCustomProperties(rule.style, names);
    } else if (rule instanceof CSSGroupingRule) {
      collectFromRules(Array.from(rule.cssRules), names);
    }
  }
}

function collectCustomProperties(declarations: CSSStyleDeclaration, names: Set<string>): void {
  for (const property of declarations) {
    if (property.startsWith("--")) {
      names.add(property);
    }
  }
}
