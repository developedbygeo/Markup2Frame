import { parsePixels } from "../styles/css-values.ts";
import { classifyTransform, shiftThatKeepsTheCentre } from "../styles/transform.ts";
import type { ExtractionContext, Point } from "../types/index.ts";

interface PlannedRotation {
  element: HTMLElement;
  degrees: number;
  shift: Point;
}

export function neutralizeRotations(context: ExtractionContext): void {
  const plannedRotations = Array.from(document.body.querySelectorAll("*")).flatMap(planRotation);

  for (const { element, degrees, shift } of plannedRotations) {
    element.style.setProperty("transition", "none", "important");
    element.style.setProperty("transform", `translate(${shift.x}px, ${shift.y}px)`, "important");
    context.rotations.set(element, degrees);
  }
}

function planRotation(element: Element): PlannedRotation[] {
  if (!(element instanceof HTMLElement)) {
    return [];
  }
  const style = getComputedStyle(element);
  const transform = classifyTransform(style.transform);
  if (transform.kind !== "ROTATION" || style.animationName !== "none") {
    return [];
  }

  const [originX = "", originY = ""] = style.transformOrigin.split(" ");
  const origin = { x: parsePixels(originX), y: parsePixels(originY) };
  if (origin.x === null || origin.y === null) {
    return [];
  }
  const fromOriginToCentre = {
    x: element.offsetWidth / 2 - origin.x,
    y: element.offsetHeight / 2 - origin.y,
  };
  return [
    {
      element,
      degrees: transform.degrees,
      shift: shiftThatKeepsTheCentre(fromOriginToCentre, transform.degrees, transform.translation),
    },
  ];
}
