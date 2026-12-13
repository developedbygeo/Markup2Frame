import type { ElementSize, PreviewFrame } from "@/types";

export function fitPreviewFrame(container: ElementSize, viewportWidth: number): PreviewFrame {
  const hasBeenMeasured = container.width > 0 && container.height > 0;
  const scale = hasBeenMeasured ? Math.min(1, container.width / viewportWidth) : 1;

  return {
    scale,
    width: viewportWidth,
    height: hasBeenMeasured ? container.height / scale : 0,
  };
}
