import type { RGBA, Variable } from "@markup2frame/schema/types";
import type { NumberPurpose, VariableLookup } from "../../types/index.ts";

const CHANNEL_TOLERANCE = 0.5 / 255;
const NUMBER_TOLERANCE = 0.01;
const NAME_HINTS: Record<NumberPurpose, RegExp> = {
  SPACING: /space|spacing|gap|gutter|pad|inset/i,
  RADIUS: /radius|radii|round|corner/i,
};

interface CreatedVariable {
  variable: Variable;
  id: string;
}

export const NO_VARIABLES: VariableLookup = {
  colorVariableId: () => null,
  numberVariableId: () => null,
};

export function createVariableLookup(variables: Variable[], ids: string[]): VariableLookup {
  const created = variables.flatMap((variable, index): CreatedVariable[] => {
    const id = ids[index];
    return id === undefined ? [] : [{ variable, id }];
  });

  return {
    colorVariableId: (color) =>
      created.find(
        ({ variable }) => variable.type === "COLOR" && isSameColor(variable.value, color),
      )?.id ?? null,
    numberVariableId: (value, purpose) => {
      const otherPurpose = purpose === "SPACING" ? "RADIUS" : "SPACING";
      const candidates = created.filter(
        ({ variable }) =>
          variable.type === "NUMBER" &&
          value !== 0 &&
          Math.abs(variable.value - value) <= NUMBER_TOLERANCE &&
          !NAME_HINTS[otherPurpose].test(variable.name),
      );
      const namedForPurpose = candidates.find(({ variable }) =>
        NAME_HINTS[purpose].test(variable.name),
      );
      return (namedForPurpose ?? candidates[0])?.id ?? null;
    },
  };
}

function isSameColor(first: RGBA, second: RGBA): boolean {
  return (["r", "g", "b", "a"] as const).every(
    (channel) => Math.abs(first[channel] - second[channel]) <= CHANNEL_TOLERANCE,
  );
}
