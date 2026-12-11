import { Button } from "@/components/ui/button";
import type { ConflictChoice } from "@/types";

interface ConflictBannerProps {
  fileName: string;
  onResolve: (keep: ConflictChoice) => void;
}

export function ConflictBanner({ fileName, onResolve }: ConflictBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-2 border-b border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
    >
      <p className="flex-1">
        {fileName} changed on disk while you have unsaved edits. Saving is paused.
      </p>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          onResolve("disk");
        }}
      >
        Load the disk version
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          onResolve("editor");
        }}
      >
        Keep my version
      </Button>
    </div>
  );
}
