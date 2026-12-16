import { PanelLeftCloseIcon, PanelLeftOpenIcon, SquareTerminalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SendToFigmaButton } from "@/features/design/SendToFigmaButton";
import { NameLayersDialog } from "@/features/layer-naming/NameLayersDialog";
import { InspectToggle } from "@/features/inspect/InspectToggle";
import { SnapshotsSheet } from "@/features/snapshots/SnapshotsSheet";
import { SettingsDialog } from "@/features/settings/SettingsDialog";
import { ViewportWidthsControl } from "@/features/viewports/ViewportWidthsControl";
import { SwitchWorkspaceDialog } from "@/features/workspace/SwitchWorkspaceDialog";

interface ToolbarProps {
  isEditorOpen: boolean;
  isTerminalOpen: boolean;
  onToggleEditor: () => void;
  onToggleTerminal: () => void;
}

export function Toolbar({
  isEditorOpen,
  isTerminalOpen,
  onToggleEditor,
  onToggleTerminal,
}: ToolbarProps) {
  const EditorIcon = isEditorOpen ? PanelLeftCloseIcon : PanelLeftOpenIcon;

  return (
    <header className="flex h-11 shrink-0 items-center gap-3 border-b bg-background px-3">
      <Button
        variant="ghost"
        size="icon"
        className="size-7"
        aria-label={isEditorOpen ? "Hide the editor" : "Show the editor"}
        aria-pressed={isEditorOpen}
        onClick={onToggleEditor}
      >
        <EditorIcon className="size-4" />
      </Button>
      <SwitchWorkspaceDialog />
      <ViewportWidthsControl />

      <div className="ml-auto flex items-center gap-2">
        <Button
          variant={isTerminalOpen ? "secondary" : "ghost"}
          size="sm"
          aria-pressed={isTerminalOpen}
          title="Toggle the terminal (Ctrl+`)"
          onClick={onToggleTerminal}
        >
          <SquareTerminalIcon />
          Terminal
        </Button>
        <SnapshotsSheet />
        <InspectToggle />
        <NameLayersDialog />
        <SendToFigmaButton />
        <SettingsDialog />
      </div>
    </header>
  );
}
