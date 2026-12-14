import { convertFileSrc } from "@tauri-apps/api/core";
import { useRef } from "react";
import { useInspectOverlay } from "@/features/inspect/use-inspect-overlay";
import { useElementSize } from "@/hooks/use-element-size";
import { useWorkspace } from "@/features/workspace/use-workspace";
import { useWorkspaceRevision } from "@/features/workspace/use-workspace-revision";
import type { PreviewLayout } from "@/types";
import { GAP_BETWEEN_PREVIEWS, layOutPreviews, PREVIEW_LABEL_HEIGHT } from "./preview-layout";

const PREVIEW_SCHEME = "m2f";
const PAGE_FILE = "index.html";
const PREVIEW_MARKER = "?m2f-preview";

interface LivePreviewProps {
  viewportWidths: number[];
}

export function LivePreview({ viewportWidths }: LivePreviewProps) {
  const { workspace } = useWorkspace();
  const revision = useWorkspaceRevision();
  const containerRef = useRef<HTMLDivElement>(null);
  const layout = layOutPreviews(useElementSize(containerRef), viewportWidths);
  const pageVersion = `${workspace?.path ?? ""}#${revision}`;

  return (
    <div
      ref={containerRef}
      className="flex h-full w-full overflow-x-auto overflow-y-hidden bg-muted"
      style={{ gap: GAP_BETWEEN_PREVIEWS }}
    >
      {viewportWidths.map((viewportWidth) => (
        <PagePreview
          key={`${pageVersion}#${viewportWidth}`}
          viewportWidth={viewportWidth}
          layout={layout}
        />
      ))}
    </div>
  );
}

interface PagePreviewProps {
  viewportWidth: number;
  layout: PreviewLayout;
}

function PagePreview({ viewportWidth, layout }: PagePreviewProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const handlePageLoaded = useInspectOverlay(frameRef, viewportWidth, layout.scale);

  return (
    <figure className="flex shrink-0 flex-col" style={{ width: viewportWidth * layout.scale }}>
      {layout.showsLabels && (
        <figcaption
          className="flex shrink-0 items-center px-2 text-xs text-muted-foreground tabular-nums"
          style={{ height: PREVIEW_LABEL_HEIGHT }}
        >
          {viewportWidth} px
        </figcaption>
      )}
      <div className="min-h-0 flex-1 overflow-hidden">
        <iframe
          ref={frameRef}
          onLoad={handlePageLoaded}
          title={`Live preview at ${viewportWidth} px`}
          src={convertFileSrc(PAGE_FILE, PREVIEW_SCHEME) + PREVIEW_MARKER}
          sandbox="allow-scripts"
          className="origin-top-left border-0 bg-white"
          style={{
            width: viewportWidth,
            height: layout.pageHeight,
            transform: `scale(${layout.scale})`,
          }}
        />
      </div>
    </figure>
  );
}
