import { convertFileSrc } from "@tauri-apps/api/core";
import { useRef } from "react";
import { useElementSize } from "@/hooks/use-element-size";
import { useWorkspace } from "@/features/workspace/use-workspace";
import { useWorkspaceRevision } from "@/features/workspace/use-workspace-revision";
import { fitPreviewFrame } from "./preview-frame";

const PREVIEW_SCHEME = "m2f";
const PAGE_FILE = "index.html";

interface LivePreviewProps {
  viewportWidth: number;
}

export function LivePreview({ viewportWidth }: LivePreviewProps) {
  const { workspace } = useWorkspace();
  const revision = useWorkspaceRevision();
  const containerRef = useRef<HTMLDivElement>(null);
  const frame = fitPreviewFrame(useElementSize(containerRef), viewportWidth);

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden bg-muted">
      <iframe
        key={`${workspace?.path ?? ""}#${revision}`}
        title="Live preview"
        src={convertFileSrc(PAGE_FILE, PREVIEW_SCHEME)}
        sandbox="allow-scripts"
        className="origin-top-left border-0 bg-white"
        style={{ width: frame.width, height: frame.height, transform: `scale(${frame.scale})` }}
      />
    </div>
  );
}
