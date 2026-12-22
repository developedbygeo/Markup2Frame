import { SettingsIcon } from "lucide-react";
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
import { McpPanel } from "@/features/mcp/McpPanel";
import { PluginConnectionPanel } from "./PluginConnectionPanel";
import { PluginFolderPanel } from "./PluginFolderPanel";
import { SettingsForm } from "./SettingsForm";

export function SettingsDialog() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="size-7" aria-label="Settings">
          <SettingsIcon className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>
            These are stored on this computer and apply to every workspace.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-6">
          <SettingsForm
            onSaved={() => {
              setIsOpen(false);
            }}
          />
          <hr />
          <PluginFolderPanel />
          <hr />
          <PluginConnectionPanel />
          <hr />
          <McpPanel />
        </div>
      </DialogContent>
    </Dialog>
  );
}
