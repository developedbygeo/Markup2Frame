import { DownloadIcon, UploadIcon } from "lucide-react";
import { useState } from "react";
import { errorMessageOf } from "@/api/backend-error";
import { chooseArchiveToImport, chooseWhereToExport, exportWorkspace } from "@/api/workspace";
import { Button } from "@/components/ui/button";
import type { WorkspaceInfo } from "@/types";
import { useWorkspace } from "./use-workspace";

export function WorkspaceTransfer() {
  const { workspace, isBusy, importWorkspace } = useWorkspace();
  const [isExporting, setIsExporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const importChosenArchive = async (): Promise<void> => {
    const archive = await chooseArchiveToImport();
    if (archive !== null) {
      setNotice(null);
      await importWorkspace(archive);
    }
  };

  const exportTo = async (open: WorkspaceInfo): Promise<void> => {
    const archive = await chooseWhereToExport(open.name);
    if (archive === null) {
      return;
    }
    setIsExporting(true);
    try {
      await exportWorkspace(archive);
      setNotice(`Exported "${open.name}" to ${archive}`);
    } catch (thrown) {
      setNotice(errorMessageOf(thrown));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <section aria-labelledby="workspace-transfer-heading" className="flex flex-col gap-3">
      <h2 id="workspace-transfer-heading" className="text-sm font-semibold">
        Move to another computer
      </h2>
      <p className="text-sm text-muted-foreground">
        Export saves a workspace as one .zip file, with its snapshots. Import unpacks such a file
        into your workspaces folder and opens it.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={isBusy}
          onClick={() => void importChosenArchive()}
        >
          <UploadIcon />
          Import workspace…
        </Button>
        {workspace !== null && (
          <Button
            type="button"
            variant="outline"
            disabled={isBusy || isExporting}
            onClick={() => void exportTo(workspace)}
          >
            <DownloadIcon />
            {isExporting ? "Exporting…" : "Export this workspace…"}
          </Button>
        )}
      </div>
      {notice !== null && (
        <p role="status" className="text-sm text-muted-foreground break-all">
          {notice}
        </p>
      )}
    </section>
  );
}
