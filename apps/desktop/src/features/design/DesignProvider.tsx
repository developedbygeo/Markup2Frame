import type { ReactNode } from "react";
import { useCallback, useMemo, useState } from "react";
import { errorMessageOf } from "@/api/backend-error";
import { extractDesign, publishDesign } from "@/api/design";
import type { DesignContextValue, DesignSummary, Published } from "@/types";
import { DesignContext } from "./design-context";
import { summariseDesign } from "./design-summary";

interface DesignProviderProps {
  viewportWidth: number;
  children: ReactNode;
}

export function DesignProvider({ viewportWidth, children }: DesignProviderProps) {
  const [summary, setSummary] = useState<DesignSummary | null>(null);
  const [published, setPublished] = useState<Published | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const sendToFigma = useCallback(async () => {
    setIsSending(true);
    setErrorMessage(null);
    try {
      const tree = await extractDesign(viewportWidth);
      setSummary(summariseDesign(tree));
      setPublished(await publishDesign());
    } catch (thrown) {
      setErrorMessage(errorMessageOf(thrown));
    } finally {
      setIsSending(false);
    }
  }, [viewportWidth]);

  const value = useMemo<DesignContextValue>(
    () => ({
      summary,
      published,
      isSending,
      errorMessage,
      sendToFigma,
      dismissError: () => {
        setErrorMessage(null);
      },
    }),
    [summary, published, isSending, errorMessage, sendToFigma],
  );

  return <DesignContext value={value}>{children}</DesignContext>;
}
