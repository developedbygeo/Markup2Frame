import { useState } from "react";
import { ErrorBanner } from "@/components/ErrorBanner";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { DesignProvider } from "@/features/design/DesignProvider";
import { useDesign } from "@/features/design/use-design";
import { EditorPane } from "@/features/editor/EditorPane";
import { InspectProvider } from "@/features/inspect/InspectProvider";
import { LivePreview } from "@/features/preview/LivePreview";
import { useSettings } from "@/features/settings/use-settings";
import { useTerminalShortcut } from "@/features/terminal/terminal-shortcut";
import { TerminalDrawer } from "@/features/terminal/TerminalDrawer";
import { useWorkspace } from "@/features/workspace/use-workspace";
import { useCollapsiblePanel } from "@/hooks/use-collapsible-panel";
import { StatusBar } from "./StatusBar";
import { Toolbar } from "./Toolbar";

const EDITOR_DEFAULT_SIZE = "40%";
const EDITOR_MIN_SIZE = "20%";
const PREVIEW_MIN_SIZE = "25%";
const WORKBENCH_MIN_SIZE = "30%";
const TERMINAL_OPEN_SIZE = "35%";
const TERMINAL_MIN_SIZE = "15%";
const COLLAPSED_SIZE = "0%";

export function AppLayout() {
  const { workspace } = useWorkspace();
  const { viewportWidths, smartLayout } = useSettings().settings;

  return (
    <DesignProvider key={workspace?.path} viewportWidths={viewportWidths} smartLayout={smartLayout}>
      <InspectProvider>
        <Workbench />
      </InspectProvider>
    </DesignProvider>
  );
}

function Workbench() {
  const { workspace } = useWorkspace();
  const design = useDesign();
  const { viewportWidths } = useSettings().settings;
  const editor = useCollapsiblePanel(true);
  const terminal = useCollapsiblePanel(false, TERMINAL_OPEN_SIZE);
  const [terminalWasOpened, setTerminalWasOpened] = useState(false);
  useTerminalShortcut(terminal.toggle);

  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <Toolbar
        isEditorOpen={editor.isOpen}
        isTerminalOpen={terminal.isOpen}
        onToggleEditor={editor.toggle}
        onToggleTerminal={terminal.toggle}
      />
      {design.errorMessage !== null && (
        <div className="border-b p-2">
          <ErrorBanner message={design.errorMessage} onDismiss={design.dismissError} />
        </div>
      )}

      <main className="min-h-0 flex-1">
        <ResizablePanelGroup orientation="vertical">
          <ResizablePanel minSize={WORKBENCH_MIN_SIZE}>
            <ResizablePanelGroup orientation="horizontal">
              <ResizablePanel
                panelRef={editor.panelRef}
                defaultSize={EDITOR_DEFAULT_SIZE}
                minSize={EDITOR_MIN_SIZE}
                collapsible
                onResize={editor.handleResize}
              >
                <EditorPane key={workspace?.path} />
              </ResizablePanel>
              <ResizableHandle />
              <ResizablePanel minSize={PREVIEW_MIN_SIZE}>
                <LivePreview viewportWidths={viewportWidths} />
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel
            panelRef={terminal.panelRef}
            defaultSize={COLLAPSED_SIZE}
            collapsedSize={COLLAPSED_SIZE}
            minSize={TERMINAL_MIN_SIZE}
            collapsible
            onResize={(size) => {
              terminal.handleResize(size);
              if (size.asPercentage > 0) {
                setTerminalWasOpened(true);
              }
            }}
          >
            {terminalWasOpened && <TerminalDrawer key={workspace?.path} />}
          </ResizablePanel>
        </ResizablePanelGroup>
      </main>
      <StatusBar />
    </div>
  );
}
