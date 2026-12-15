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

const DEGREES_PER_ANGLE_UNIT: Partial<Record<string, number>> = {
  deg: 1,
  grad: 0.9,
  rad: 180 / Math.PI,
  turn: 360,
};

export function parseAngle(cssAngle: string): number | null {
  const match = /^(-?\d*\.?\d+)(deg|grad|rad|turn)$/.exec(cssAngle.trim());
  const degreesPerUnit = DEGREES_PER_ANGLE_UNIT[match?.[2] ?? ""];
  if (match?.[1] === undefined || degreesPerUnit === undefined) {
    return null;
  }
  return Number(match[1]) * degreesPerUnit;
}

export function parseLengthPercentage(cssLength: string, fullLength: number): number | null {
  const length = cssLength.trim();
  const pixels = parsePixels(length);
  if (pixels !== null) {
    return pixels;
  }
  const percentage = parsePercentage(length);
  if (percentage !== null) {
    return percentage * fullLength;
  }

  const sum = /^calc\((-?\d*\.?\d+%) ([+-]) (\d*\.?\d+px)\)$/.exec(length);
  const share = parsePercentage(sum?.[1] ?? "");
  const offset = parsePixels(sum?.[3] ?? "");
  if (share === null || offset === null) {
    return null;
  }
  return share * fullLength + (sum?.[2] === "-" ? -offset : offset);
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
