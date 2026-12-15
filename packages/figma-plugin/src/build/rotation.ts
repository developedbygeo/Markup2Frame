import type { Node } from "@markup2frame/schema/types";

const TRANSFORM_DECIMALS = 6;

export function figmaRotationOf(node: Node): number {
  const clockwiseDegrees = node.rotation ?? 0;
  return clockwiseDegrees === 0 ? 0 : -clockwiseDegrees;
}

export function transformAboutCentre(node: Node): Transform | null {
  const clockwiseDegrees = node.rotation ?? 0;
  if (clockwiseDegrees === 0) {
    return null;
  }

  const angle = (clockwiseDegrees * Math.PI) / 180;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const halfWidth = node.width / 2;
  const halfHeight = node.height / 2;
  const centre = { x: node.x + halfWidth, y: node.y + halfHeight };

  return [
    [round(cosine), round(-sine), round(centre.x - (cosine * halfWidth - sine * halfHeight))],
    [round(sine), round(cosine), round(centre.y - (sine * halfWidth + cosine * halfHeight))],
  ];
}

function round(value: number): number {
  const rounded = Number(value.toFixed(TRANSFORM_DECIMALS));
  return rounded === 0 ? 0 : rounded;
}
