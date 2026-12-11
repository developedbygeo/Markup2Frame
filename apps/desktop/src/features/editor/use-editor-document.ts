import { useCallback, useEffect, useReducer, useState } from "react";
import { errorMessageOf } from "@/api/backend-error";
import { readWorkspaceFile, writeWorkspaceFile } from "@/api/workspace";
import { useWorkspaceRevision } from "@/features/workspace/use-workspace-revision";
import type { ConflictChoice, EditorDocumentState } from "@/types";
import {
  EMPTY_DOCUMENT,
  reduceEditorDocument,
  saveStatusOf,
  textToAutosave,
} from "./editor-document";

const AUTOSAVE_DELAY_IN_MILLISECONDS = 300;

export function useEditorDocument(filePath: string): EditorDocumentState {
  const [document, dispatch] = useReducer(reduceEditorDocument, EMPTY_DOCUMENT);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const workspaceRevision = useWorkspaceRevision();
  const unsavedText = textToAutosave(document);

  useEffect(() => {
    let isLatestRead = true;

    readWorkspaceFile(filePath).then(
      (text) => {
        if (isLatestRead) {
          dispatch({ type: "diskRead", text });
        }
      },
      (thrown: unknown) => {
        if (isLatestRead) {
          setErrorMessage(errorMessageOf(thrown));
        }
      },
    );

    return () => {
      isLatestRead = false;
    };
  }, [filePath, workspaceRevision]);

  useEffect(() => {
    if (unsavedText === null) {
      return;
    }

    const autosave = setTimeout(() => {
      writeWorkspaceFile(filePath, unsavedText).then(
        () => {
          dispatch({ type: "saved", text: unsavedText });
        },
        (thrown: unknown) => {
          setErrorMessage(errorMessageOf(thrown));
        },
      );
    }, AUTOSAVE_DELAY_IN_MILLISECONDS);

    return () => {
      clearTimeout(autosave);
    };
  }, [filePath, unsavedText]);

  const edit = useCallback((text: string) => {
    dispatch({ type: "edited", text });
  }, []);
  const resolveConflict = useCallback((keep: ConflictChoice) => {
    dispatch({ type: "conflictResolved", keep });
  }, []);
  const dismissError = useCallback(() => {
    setErrorMessage(null);
  }, []);

  return {
    document,
    saveStatus: saveStatusOf(document),
    errorMessage,
    edit,
    resolveConflict,
    dismissError,
  };
}
