import type { EditorDocument, EditorDocumentEvent, SaveStatus } from "@/types";

export const EMPTY_DOCUMENT: EditorDocument = {
  isLoaded: false,
  text: "",
  savedText: "",
  conflictingDiskText: null,
};

export function reduceEditorDocument(
  document: EditorDocument,
  event: EditorDocumentEvent,
): EditorDocument {
  switch (event.type) {
    case "diskRead":
      return applyDiskText(document, event.text);
    case "edited":
      return { ...document, text: event.text };
    case "saved":
      return { ...document, savedText: event.text };
    case "conflictResolved":
      return resolveConflict(document, event.keep);
  }
}

export function hasUnsavedChanges(document: EditorDocument): boolean {
  return document.text !== document.savedText;
}

export function textToAutosave(document: EditorDocument): string | null {
  const canSave = document.isLoaded && document.conflictingDiskText === null;
  return canSave && hasUnsavedChanges(document) ? document.text : null;
}

export function saveStatusOf(document: EditorDocument): SaveStatus {
  if (!document.isLoaded) {
    return "loading";
  }
  if (document.conflictingDiskText !== null) {
    return "conflict";
  }
  return hasUnsavedChanges(document) ? "unsaved" : "saved";
}

function applyDiskText(document: EditorDocument, diskText: string): EditorDocument {
  const isEchoOfOwnSave = document.isLoaded && diskText === document.savedText;
  if (isEchoOfOwnSave) {
    return document;
  }
  if (!document.isLoaded || !hasUnsavedChanges(document)) {
    return { isLoaded: true, text: diskText, savedText: diskText, conflictingDiskText: null };
  }
  if (diskText === document.text) {
    return { ...document, savedText: diskText, conflictingDiskText: null };
  }
  return { ...document, conflictingDiskText: diskText };
}

function resolveConflict(document: EditorDocument, keep: "disk" | "editor"): EditorDocument {
  const diskText = document.conflictingDiskText;
  if (diskText === null) {
    return document;
  }

  const text = keep === "disk" ? diskText : document.text;
  return { isLoaded: true, text, savedText: diskText, conflictingDiskText: null };
}
