import type { OverlayMessage } from "@markup2frame/inspect-overlay/types";
import type { RefObject } from "react";
import { useCallback, useEffect, useState } from "react";
import { useInspect } from "./use-inspect";

const SANDBOXED_PAGE_HAS_NO_ORIGIN = "*";

export function useInspectOverlay(
  frameRef: RefObject<HTMLIFrameElement | null>,
  viewportWidth: number,
  scale: number,
): () => void {
  const { viewports, isInspecting, focusRequest } = useInspect();
  const [loadedPageCount, setLoadedPageCount] = useState(0);
  const nodes = viewports.find((viewport) => viewport.viewportWidth === viewportWidth)?.nodes;

  const tellOverlay = useCallback(
    (message: OverlayMessage) => {
      frameRef.current?.contentWindow?.postMessage(message, SANDBOXED_PAGE_HAS_NO_ORIGIN);
    },
    [frameRef],
  );

  useEffect(() => {
    if (isInspecting && nodes !== undefined) {
      tellOverlay({ type: "m2f:inspect", nodes, scale });
    } else {
      tellOverlay({ type: "m2f:stop" });
    }
  }, [tellOverlay, isInspecting, nodes, scale, loadedPageCount]);

  useEffect(() => {
    if (isInspecting && focusRequest !== null) {
      tellOverlay({ type: "m2f:focus", nodeId: focusRequest.nodeId });
    }
  }, [tellOverlay, isInspecting, focusRequest]);

  return useCallback(() => {
    setLoadedPageCount((count) => count + 1);
  }, []);
}
