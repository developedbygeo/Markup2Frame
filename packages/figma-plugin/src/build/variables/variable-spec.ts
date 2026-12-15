import type { Variable } from "@markup2frame/schema/types";
import type { VariableSpec } from "../../types/index.ts";

const CHARACTERS_FIGMA_REJECTS = /[.{}]/g;

export function figmaVariableName(cssName: string): string {
  const withoutDashes = cssName.replace(/^--/, "").replace(CHARACTERS_FIGMA_REJECTS, "-");
  return withoutDashes === "" ? "unnamed" : withoutDashes;
}

export function toVariableSpec(variable: Variable): VariableSpec {
  const name = figmaVariableName(variable.name);
  return variable.type === "COLOR"
    ? { name, type: "COLOR", value: variable.value }
    : { name, type: "FLOAT", value: variable.value };
}
