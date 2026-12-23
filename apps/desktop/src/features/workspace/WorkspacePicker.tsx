import { FolderOpenIcon } from "lucide-react";
import { chooseFolder } from "@/api/workspace";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Button } from "@/components/ui/button";
import { NewWorkspaceForm } from "./NewWorkspaceForm";
import { WorkspaceTransfer } from "./WorkspaceTransfer";
import { useWorkspace } from "./use-workspace";

export function WorkspacePicker() {
  const { recentWorkspaces, errorMessage, isBusy, openWorkspace, dismissError } = useWorkspace();

  const openChosenFolder = async (): Promise<void> => {
    const folder = await chooseFolder();
    if (folder !== null) {
      await openWorkspace(folder);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {errorMessage !== null && <ErrorBanner message={errorMessage} onDismiss={dismissError} />}

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">New workspace</h2>
        <NewWorkspaceForm />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Existing folder</h2>
        <Button
          type="button"
          variant="outline"
          className="self-start"
          disabled={isBusy}
          onClick={() => void openChosenFolder()}
        >
          <FolderOpenIcon />
          Open folder…
        </Button>
      </section>

      <WorkspaceTransfer />

      {recentWorkspaces.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold">Recent</h2>
          <ul className="flex flex-col">
            {recentWorkspaces.map((recent) => (
              <li key={recent.path}>
                <button
                  type="button"
                  disabled={isBusy}
                  className="flex w-full flex-col rounded-md px-2 py-1.5 text-left hover:bg-accent disabled:opacity-50"
                  onClick={() => void openWorkspace(recent.path)}
                >
                  <span className="text-sm font-medium">{recent.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{recent.path}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
