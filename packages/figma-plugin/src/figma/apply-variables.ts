import type { NumberBinding, VariableSpec } from "../types/index.ts";

const COLLECTION_NAME = "Markup2Frame";

export type VariablesById = Map<string, Variable>;

export async function createOrUpdateVariables(
  specs: VariableSpec[],
  variablesById: VariablesById,
): Promise<string[]> {
  const collection = await findOrCreateCollection();
  const existingVariables = await figma.variables.getLocalVariablesAsync();
  const inCollection = existingVariables.filter(
    (variable) => variable.variableCollectionId === collection.id,
  );

  return specs.map((spec) => {
    const variable =
      inCollection.find(
        (existing) => existing.name === spec.name && existing.resolvedType === spec.type,
      ) ?? figma.variables.createVariable(spec.name, collection, spec.type);
    variable.setValueForMode(collection.defaultModeId, spec.value);
    variablesById.set(variable.id, variable);
    return variable.id;
  });
}

async function findOrCreateCollection(): Promise<VariableCollection> {
  const collections = await figma.variables.getLocalVariableCollectionsAsync();
  return (
    collections.find((collection) => collection.name === COLLECTION_NAME) ??
    figma.variables.createVariableCollection(COLLECTION_NAME)
  );
}

export function bindNumbers(
  node: FrameNode | RectangleNode,
  bindings: NumberBinding[],
  variablesById: VariablesById,
): void {
  for (const binding of bindings) {
    const variable = variablesById.get(binding.variableId);
    if (variable !== undefined) {
      node.setBoundVariable(binding.field, variable);
    }
  }
}
