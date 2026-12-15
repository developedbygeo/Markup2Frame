import { HistoryIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { countLabel } from "@/features/design/design-summary";
import type { Snapshot } from "@/types";
import { snapshotAgeLabel } from "./snapshot-age";
import { useSnapshots } from "./use-snapshots";

export function SnapshotsSheet() {
  const [isOpen, setIsOpen] = useState(false);
  const { snapshots, loadedAt, isLoading, restoringId, errorMessage, load, restore } =
    useSnapshots();
  const hasNoSnapshots = snapshots.length === 0 && !isLoading && errorMessage === null;

  const showOrHide = (shouldShow: boolean) => {
    setIsOpen(shouldShow);
    if (shouldShow) {
      void load();
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={showOrHide}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" title="Snapshots of the workspace files">
          <HistoryIcon />
          Snapshots
        </Button>
      </SheetTrigger>
      <SheetContent className="flex flex-col gap-0 sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Snapshots</SheetTitle>
          <SheetDescription>
            The workspace files are saved each time you send to Figma. Restoring a snapshot saves
            the current files first, so it can be undone.
          </SheetDescription>
        </SheetHeader>
        {errorMessage !== null && (
          <p role="alert" className="px-4 pb-3 text-sm text-destructive">
            {errorMessage}
          </p>
        )}
        {hasNoSnapshots && (
          <p className="px-4 text-sm text-muted-foreground">
            No snapshots yet. The first one is saved when you send to Figma.
          </p>
        )}
        <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 pb-4">
          {snapshots.map((snapshot) => (
            <SnapshotRow
              key={snapshot.id}
              snapshot={snapshot}
              now={loadedAt}
              isRestoring={restoringId === snapshot.id}
              isDisabled={restoringId !== null}
              onRestore={() => void restore(snapshot.id)}
            />
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}

interface SnapshotRowProps {
  snapshot: Snapshot;
  now: number;
  isRestoring: boolean;
  isDisabled: boolean;
  onRestore: () => void;
}

function SnapshotRow({ snapshot, now, isRestoring, isDisabled, onRestore }: SnapshotRowProps) {
  const savedAt = new Date(snapshot.createdAt);

  return (
    <li className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
      <div className="flex min-w-0 flex-col">
        <time dateTime={savedAt.toISOString()} title={savedAt.toLocaleString()}>
          {snapshotAgeLabel(snapshot.createdAt, now)}
        </time>
        <span className="text-xs text-muted-foreground">
          {savedAt.toLocaleString()} · {countLabel(snapshot.fileCount, "file")}
        </span>
      </div>
      <Button variant="outline" size="sm" disabled={isDisabled} onClick={onRestore}>
        {isRestoring ? "Restoring…" : "Restore"}
      </Button>
    </li>
  );
}
