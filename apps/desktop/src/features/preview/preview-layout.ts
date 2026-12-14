import type { ElementSize, PreviewLayout } from "@/types";

export const GAP_BETWEEN_PREVIEWS = 24;
export const PREVIEW_LABEL_HEIGHT = 24;
const SMALLEST_READABLE_SCALE = 0.25;

export function layOutPreviews(container: ElementSize, viewportWidths: number[]): PreviewLayout {
  const showsLabels = viewportWidths.length > 1;
  const hasBeenMeasured = container.width > 0 && container.height > 0;
  if (!hasBeenMeasured) {
    return { scale: 1, pageHeight: 0, showsLabels };
  }

  const widthOfAllPages = viewportWidths.reduce((total, width) => total + width, 0);
  const widthOfAllGaps = GAP_BETWEEN_PREVIEWS * (viewportWidths.length - 1);
  const scaleThatFitsEverything = (container.width - widthOfAllGaps) / widthOfAllPages;
  const scale = Math.min(1, Math.max(SMALLEST_READABLE_SCALE, scaleThatFitsEverything));

  const visibleHeight = container.height - (showsLabels ? PREVIEW_LABEL_HEIGHT : 0);
  return { scale, pageHeight: visibleHeight / scale, showsLabels };
}
