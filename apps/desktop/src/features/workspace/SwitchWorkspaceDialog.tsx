import { ChevronsUpDownIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useWorkspace } from "./use-workspace";
import { WorkspacePicker } from "./WorkspacePicker";

export function SwitchWorkspaceDialog() {
  const { workspace } = useWorkspace();
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  const currentPath = workspace?.path ?? null;
  const isOpen = openedFor !== null && openedFor === currentPath;

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(shouldOpen) => {
        setOpenedFor(shouldOpen ? currentPath : null);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5">
          <span className="max-w-60 truncate font-medium">{workspace?.name}</span>
          <ChevronsUpDownIcon className="size-3.5 text-muted-foreground" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Switch workspace</DialogTitle>
          <DialogDescription>
            Create a workspace, open a folder, or go back to a recent one.
          </DialogDescription>
        </DialogHeader>
        <WorkspacePicker />
      </DialogContent>
    </Dialog>
  );
}
