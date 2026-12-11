import { ErrorBanner } from "@/components/ErrorBanner";
import type { SaveStatus } from "@/types";
import { CodeEditor } from "./CodeEditor";
import { ConflictBanner } from "./ConflictBanner";
import { useEditorDocument } from "./use-editor-document";

const PAGE_FILE = "index.html";

const SAVE_STATUS_LABELS: Record<SaveStatus, string> = {
  loading: "Loading…",
  saved: "Saved",
  unsaved: "Saving…",
  conflict: "Not saved",
};

export function EditorPane() {
  const editor = useEditorDocument(PAGE_FILE);

  return (
    <section aria-label="Editor" className="flex h-full min-w-0 flex-col">
      <header className="flex h-8 shrink-0 items-center justify-between border-b px-3 text-xs">
        <span className="font-medium">{PAGE_FILE}</span>
        <span className="text-muted-foreground" aria-live="polite">
          {SAVE_STATUS_LABELS[editor.saveStatus]}
        </span>
      </header>

      {editor.errorMessage !== null && (
        <div className="border-b p-2">
          <ErrorBanner message={editor.errorMessage} onDismiss={editor.dismissError} />
        </div>
      )}
      {editor.saveStatus === "conflict" && (
        <ConflictBanner fileName={PAGE_FILE} onResolve={editor.resolveConflict} />
      )}

      <div className="min-h-0 flex-1">
        <CodeEditor value={editor.document.text} onChange={editor.edit} />
      </div>
    </section>
  );
}
