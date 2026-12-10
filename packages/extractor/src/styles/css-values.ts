export function parsePixels(cssLength: string): number | null {
  const match = /^(-?\d*\.?\d+(?:e-?\d+)?)(px)?$/.exec(cssLength.trim());
  if (match?.[1] === undefined) {
    return null;
  }
  return Number(match[1]);
}

export function parsePercentage(cssPercentage: string): number | null {
  const match = /^(-?\d*\.?\d+)%$/.exec(cssPercentage.trim());
  if (match?.[1] === undefined) {
    return null;
  }
  return Number(match[1]) / 100;
}

export function clampToRatio(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function splitOutsideParentheses(text: string, separator: "," | " "): string[] {
  const parts: string[] = [];
  let currentPart = "";
  let parenthesisDepth = 0;

  for (const character of text) {
    if (character === "(") {
      parenthesisDepth += 1;
    } else if (character === ")") {
      parenthesisDepth -= 1;
    }

    const isSeparator = character === separator && parenthesisDepth === 0;
    if (isSeparator) {
      parts.push(currentPart);
      currentPart = "";
    } else {
      currentPart += character;
    }
  }
  parts.push(currentPart);

  return parts.map((part) => part.trim()).filter((part) => part !== "");
}
