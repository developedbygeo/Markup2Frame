import type { RefObject } from "react";
import { useEffect, useState } from "react";
import type { ElementSize } from "@/types";

const NOT_MEASURED: ElementSize = { width: 0, height: 0 };

export function useElementSize(elementRef: RefObject<HTMLElement | null>): ElementSize {
  const [size, setSize] = useState(NOT_MEASURED);

  useEffect(() => {
    const element = elementRef.current;
    if (element === null) {
      return;
    }

    const observer = new ResizeObserver(([entry]) => {
      if (entry !== undefined) {
        setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
      }
    });
    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [elementRef]);

  return size;
}
