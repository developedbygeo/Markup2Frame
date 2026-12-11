import { describe, expect, it } from "vitest";
import type { EditorDocument, EditorDocumentEvent } from "@/types";
import {
  EMPTY_DOCUMENT,
  hasUnsavedChanges,
  reduceEditorDocument,
  saveStatusOf,
  textToAutosave,
} from "./editor-document";

function after(...events: EditorDocumentEvent[]): EditorDocument {
  return events.reduce(reduceEditorDocument, EMPTY_DOCUMENT);
}

const loaded: EditorDocumentEvent = { type: "diskRead", text: "<p>disk</p>" };
const edited: EditorDocumentEvent = { type: "edited", text: "<p>mine</p>" };
const changedOnDisk: EditorDocumentEvent = { type: "diskRead", text: "<p>agent</p>" };

describe("loading", () => {
  it("starts in a loading state with nothing to save", () => {
    expect(saveStatusOf(EMPTY_DOCUMENT)).toBe("loading");
    expect(textToAutosave(EMPTY_DOCUMENT)).toBeNull();
  });

  it("shows the file from disk as saved", () => {
    const document = after(loaded);

    expect(document.text).toBe("<p>disk</p>");
    expect(saveStatusOf(document)).toBe("saved");
  });

  it("does not save edits made before the file was loaded", () => {
    expect(textToAutosave(after(edited))).toBeNull();
  });
});

describe("editing and saving", () => {
  it("marks an edit as unsaved and offers it for autosave", () => {
    const document = after(loaded, edited);

    expect(hasUnsavedChanges(document)).toBe(true);
    expect(saveStatusOf(document)).toBe("unsaved");
    expect(textToAutosave(document)).toBe("<p>mine</p>");
  });

  it("is saved again once the edit was written", () => {
    const document = after(loaded, edited, { type: "saved", text: "<p>mine</p>" });

    expect(saveStatusOf(document)).toBe("saved");
    expect(textToAutosave(document)).toBeNull();
  });

  it("stays unsaved when more was typed while the save was running", () => {
    const typedMore: EditorDocumentEvent = { type: "edited", text: "<p>mine!</p>" };

    const document = after(loaded, edited, typedMore, { type: "saved", text: "<p>mine</p>" });

    expect(textToAutosave(document)).toBe("<p>mine!</p>");
  });
});

describe("changes on disk", () => {
  it("ignores the file event caused by its own save", () => {
    const saved = after(loaded, edited, { type: "saved", text: "<p>mine</p>" });

    const document = reduceEditorDocument(saved, { type: "diskRead", text: "<p>mine</p>" });

    expect(document).toBe(saved);
  });

  it("reloads an outside change when there are no unsaved edits", () => {
    const document = after(loaded, changedOnDisk);

    expect(document.text).toBe("<p>agent</p>");
    expect(saveStatusOf(document)).toBe("saved");
  });

  it("keeps unsaved edits and reports a conflict when the file changed outside", () => {
    const document = after(loaded, edited, changedOnDisk);

    expect(document.text).toBe("<p>mine</p>");
    expect(saveStatusOf(document)).toBe("conflict");
  });

  it("does not overwrite the outside change while the conflict is open", () => {
    expect(textToAutosave(after(loaded, edited, changedOnDisk))).toBeNull();
  });

  it("sees no conflict when the outside change equals what was typed", () => {
    const sameAsTyped: EditorDocumentEvent = { type: "diskRead", text: "<p>mine</p>" };

    expect(saveStatusOf(after(loaded, edited, sameAsTyped))).toBe("saved");
  });
});

describe("resolving a conflict", () => {
  it("loads the disk version when asked to", () => {
    const document = after(loaded, edited, changedOnDisk, {
      type: "conflictResolved",
      keep: "disk",
    });

    expect(document.text).toBe("<p>agent</p>");
    expect(saveStatusOf(document)).toBe("saved");
  });

  it("keeps the editor's version and saves it over the disk version", () => {
    const document = after(loaded, edited, changedOnDisk, {
      type: "conflictResolved",
      keep: "editor",
    });

    expect(document.text).toBe("<p>mine</p>");
    expect(textToAutosave(document)).toBe("<p>mine</p>");
  });

  it("does nothing when there is no conflict", () => {
    const document = after(loaded);

    expect(reduceEditorDocument(document, { type: "conflictResolved", keep: "disk" })).toBe(
      document,
    );
  });
});
