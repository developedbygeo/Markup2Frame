import { useState } from "react";
import { usePanelRef } from "react-resizable-panels";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { ErrorBanner } from "@/components/ErrorBanner";
import { DesignProvider } from "@/features/design/DesignProvider";
import { useDesign } from "@/features/design/use-design";
import { EditorPane } from "@/features/editor/EditorPane";
import { LivePreview } from "@/features/preview/LivePreview";
import { DEFAULT_VIEWPORT_WIDTH } from "@/features/preview/preview-frame";
import { useWorkspace } from "@/features/workspace/use-workspace";
import { StatusBar } from "./StatusBar";
import { Toolbar } from "./Toolbar";

const EDITOR_DEFAULT_SIZE = "40%";
const EDITOR_MIN_SIZE = "20%";
const PREVIEW_MIN_SIZE = "25%";

export function AppLayout() {
  const { workspace } = useWorkspace();

  return (
    <DesignProvider key={workspace?.path} viewportWidth={DEFAULT_VIEWPORT_WIDTH}>
      <Workbench />
    </DesignProvider>
  );
}

function Workbench() {
  const { workspace } = useWorkspace();
  const design = useDesign();
  const editorPanelRef = usePanelRef();
  const [isEditorOpen, setIsEditorOpen] = useState(true);

  const toggleEditor = (): void => {
    const editorPanel = editorPanelRef.current;
    if (editorPanel === null) {
      return;
    }
    if (editorPanel.isCollapsed()) {
      editorPanel.expand();
    } else {
      editorPanel.collapse();
    }
  };

  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <Toolbar
        viewportWidth={DEFAULT_VIEWPORT_WIDTH}
        isEditorOpen={isEditorOpen}
        onToggleEditor={toggleEditor}
      />
      {design.errorMessage !== null && (
        <div className="border-b p-2">
          <ErrorBanner message={design.errorMessage} onDismiss={design.dismissError} />
        </div>
      )}
      <main className="min-h-0 flex-1">
        <ResizablePanelGroup orientation="horizontal">
          <ResizablePanel
            panelRef={editorPanelRef}
            defaultSize={EDITOR_DEFAULT_SIZE}
            minSize={EDITOR_MIN_SIZE}
            collapsible
            onResize={(size) => {
              setIsEditorOpen(size.asPercentage > 0);
            }}
          >
            <EditorPane key={workspace?.path} />
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel minSize={PREVIEW_MIN_SIZE}>
            <LivePreview viewportWidth={DEFAULT_VIEWPORT_WIDTH} />
          </ResizablePanel>
        </ResizablePanelGroup>
      </main>
      <StatusBar />
    </div>
  );
}
