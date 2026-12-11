import type { RefObject } from "react";
import { useCallback, useState } from "react";
import type { PanelImperativeHandle, PanelSize } from "react-resizable-panels";
import { usePanelRef } from "react-resizable-panels";

interface CollapsiblePanel {
  panelRef: RefObject<PanelImperativeHandle | null>;
  isOpen: boolean;
  toggle: () => void;
  handleResize: (size: PanelSize) => void;
}

export function useCollapsiblePanel(startsOpen: boolean, openSize?: string): CollapsiblePanel {
  const panelRef = usePanelRef();
  const [isOpen, setIsOpen] = useState(startsOpen);

  const toggle = useCallback(() => {
    const panel = panelRef.current;
    if (panel === null) {
      return;
    }
    if (!panel.isCollapsed()) {
      panel.collapse();
    } else if (openSize === undefined) {
      panel.expand();
    } else {
      panel.resize(openSize);
    }
  }, [panelRef, openSize]);

  const handleResize = useCallback((size: PanelSize) => {
    setIsOpen(size.asPercentage > 0);
  }, []);

  return { panelRef, isOpen, toggle, handleResize };
}
