export interface EditorDocument {
  isLoaded: boolean;
  text: string;
  savedText: string;
  conflictingDiskText: string | null;
}

export type ConflictChoice = "disk" | "editor";

export type EditorDocumentEvent =
  | { type: "diskRead"; text: string }
  | { type: "edited"; text: string }
  | { type: "saved"; text: string }
  | { type: "conflictResolved"; keep: ConflictChoice };

export type SaveStatus = "loading" | "saved" | "unsaved" | "conflict";

export interface EditorDocumentState {
  document: EditorDocument;
  saveStatus: SaveStatus;
  errorMessage: string | null;
  edit: (text: string) => void;
  resolveConflict: (keep: ConflictChoice) => void;
  dismissError: () => void;
}
