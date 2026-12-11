import { useWorkspace } from "@/features/workspace/use-workspace";

export function StatusBar() {
  const { workspace } = useWorkspace();

  return (
    <footer className="flex h-7 shrink-0 items-center border-t bg-background px-3 text-xs text-muted-foreground">
      <span className="truncate">{workspace?.path}</span>
    </footer>
  );
}
