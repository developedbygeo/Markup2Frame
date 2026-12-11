import { SwitchWorkspaceDialog } from "@/features/workspace/SwitchWorkspaceDialog";

interface ToolbarProps {
  viewportWidth: number;
}

export function Toolbar({ viewportWidth }: ToolbarProps) {
  return (
    <header className="flex h-11 shrink-0 items-center gap-3 border-b bg-background px-3">
      <SwitchWorkspaceDialog />
      <span className="text-xs text-muted-foreground">Viewport {viewportWidth} px</span>
    </header>
  );
}
