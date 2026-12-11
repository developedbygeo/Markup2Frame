import { PanelLeftCloseIcon, PanelLeftOpenIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SendToFigmaButton } from "@/features/design/SendToFigmaButton";
import { SwitchWorkspaceDialog } from "@/features/workspace/SwitchWorkspaceDialog";

interface ToolbarProps {
  viewportWidth: number;
  isEditorOpen: boolean;
  onToggleEditor: () => void;
}

export function Toolbar({ viewportWidth, isEditorOpen, onToggleEditor }: ToolbarProps) {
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
      <span className="text-xs text-muted-foreground">Viewport {viewportWidth} px</span>
      <div className="ml-auto">
        <SendToFigmaButton />
      </div>
    </header>
  );
}
