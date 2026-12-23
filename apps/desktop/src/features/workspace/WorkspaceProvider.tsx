import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { errorMessageOf } from "@/api/backend-error";
import * as workspaceApi from "@/api/workspace";
import type { WorkspaceContextValue, WorkspaceInfo } from "@/types";
import { loadRecentWorkspaces, saveRecentWorkspaces, withMostRecent } from "./recent-workspaces";
import { chosenFolderOrDefault } from "@/features/settings/settings";
import { useSettings } from "@/features/settings/use-settings";
import { WorkspaceContext } from "./workspace-context";

interface WorkspaceProviderProps {
  children: ReactNode;
}

export function WorkspaceProvider({ children }: WorkspaceProviderProps) {
  const [workspace, setWorkspace] = useState<WorkspaceInfo | null>(null);
  const [recentWorkspaces, setRecentWorkspaces] = useState(() =>
    loadRecentWorkspaces(localStorage),
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const workspacesFolder = chosenFolderOrDefault(useSettings().settings);

  const showOpened = useCallback((opened: WorkspaceInfo) => {
    setWorkspace(opened);
    setRecentWorkspaces((recent) => {
      const updated = withMostRecent(recent, opened);
      saveRecentWorkspaces(localStorage, updated);
      return updated;
    });
  }, []);

  useEffect(() => {
    const listening = workspaceApi.onWorkspaceOpened(showOpened);
    return () => {
      void listening.then((stopListening) => {
        stopListening();
      });
    };
  }, [showOpened]);

  const activate = useCallback(
    async (opening: Promise<WorkspaceInfo>) => {
      setIsBusy(true);
      setErrorMessage(null);
      try {
        showOpened(await opening);
      } catch (thrown) {
        setErrorMessage(errorMessageOf(thrown));
      } finally {
        setIsBusy(false);
      }
    },
    [showOpened],
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      workspace,
      recentWorkspaces,
      errorMessage,
      isBusy,
      createWorkspace: (name, html) =>
        activate(workspaceApi.createWorkspace(name, html, workspacesFolder)),
      openWorkspace: (path) => activate(workspaceApi.openWorkspace(path)),
      importWorkspace: (archive) =>
        activate(workspaceApi.importWorkspace(archive, workspacesFolder)),
      dismissError: () => {
        setErrorMessage(null);
      },
    }),
    [workspace, recentWorkspaces, errorMessage, isBusy, activate, workspacesFolder],
  );

  return <WorkspaceContext value={value}>{children}</WorkspaceContext>;
}
