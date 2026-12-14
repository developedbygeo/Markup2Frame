import type { ReactNode } from "react";
import { useCallback, useMemo, useState } from "react";
import { useDesign } from "@/features/design/use-design";
import type { FocusRequest, InspectContextValue } from "@/types";
import { InspectContext } from "./inspect-context";
import { inspectViewports } from "./inspected-nodes";

interface InspectProviderProps {
  children: ReactNode;
}

export function InspectProvider({ children }: InspectProviderProps) {
  const { tree, matchesThePage } = useDesign();
  const [wantsToInspect, setWantsToInspect] = useState(false);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);

  const viewports = useMemo(() => (tree === null ? [] : inspectViewports(tree)), [tree]);
  const canInspect = tree !== null && matchesThePage;

  const toggleInspecting = useCallback(() => {
    setWantsToInspect((current) => !current);
    setFocusRequest(null);
  }, []);

  const showNodeInPreview = useCallback((nodeId: string) => {
    setWantsToInspect(true);
    setFocusRequest((previous) => ({
      nodeId,
      requestNumber: (previous?.requestNumber ?? 0) + 1,
    }));
  }, []);

  const value = useMemo<InspectContextValue>(
    () => ({
      viewports,
      canInspect,
      isInspecting: canInspect && wantsToInspect,
      focusRequest,
      toggleInspecting,
      showNodeInPreview,
    }),
    [viewports, canInspect, wantsToInspect, focusRequest, toggleInspecting, showNodeInPreview],
  );

  return <InspectContext value={value}>{children}</InspectContext>;
}
