const STORAGE_KEY_PREFIX = "m2f.localModel:";

export function loadRememberedModelId(
  storage: Pick<Storage, "getItem">,
  workspacePath: string,
): string | null {
  return storage.getItem(STORAGE_KEY_PREFIX + workspacePath);
}

export function rememberModelId(
  storage: Pick<Storage, "setItem">,
  workspacePath: string,
  modelId: string,
): void {
  storage.setItem(STORAGE_KEY_PREFIX + workspacePath, modelId);
}
