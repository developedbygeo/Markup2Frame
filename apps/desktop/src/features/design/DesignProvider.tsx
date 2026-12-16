import type { ReactNode } from "react";
import { useCallback, useMemo, useState } from "react";
import { errorMessageOf } from "@/api/backend-error";
import type { DesignTree } from "@markup2frame/schema/types";
import { extractDesign, publishDesign } from "@/api/design";
import { applyLayerNames as applyLayerNamesInBackend } from "@/api/layer-naming";
import { createSnapshot } from "@/api/snapshots";
import { useWorkspaceRevision } from "@/features/workspace/use-workspace-revision";
import type { DesignContextValue, DesignSummary, Published } from "@/types";
import { DesignContext } from "./design-context";
import { summariseDesign } from "./design-summary";

interface Extraction {
  tree: DesignTree;
  summary: DesignSummary;
  revision: number;
}

interface DesignProviderProps {
  viewportWidths: number[];
  smartLayout: boolean;
  children: ReactNode;
}

export function DesignProvider({ viewportWidths, smartLayout, children }: DesignProviderProps) {
  const revision = useWorkspaceRevision();
  const [extraction, setExtraction] = useState<Extraction | null>(null);
  const [published, setPublished] = useState<Published | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const sendToFigma = useCallback(async () => {
    setIsSending(true);
    setErrorMessage(null);
    try {
      await createSnapshot();
      const tree = await extractDesign(viewportWidths, smartLayout);
      setExtraction({ tree, summary: summariseDesign(tree), revision });
      setPublished(await publishDesign());
    } catch (thrown) {
      setErrorMessage(errorMessageOf(thrown));
    } finally {
      setIsSending(false);
    }
  }, [viewportWidths, smartLayout, revision]);

  const applyLayerNames = useCallback(async (names: Record<string, string>) => {
    const tree = await applyLayerNamesInBackend(names);
    setExtraction((current) =>
      current === null ? null : { ...current, tree, summary: summariseDesign(tree) },
    );
    setPublished(await publishDesign());
  }, []);

  const value = useMemo<DesignContextValue>(
    () => ({
      tree: extraction?.tree ?? null,
      matchesThePage: extraction?.revision === revision,
      summary: extraction?.summary ?? null,
      published,
      isSending,
      errorMessage,
      sendToFigma,
      applyLayerNames,
      dismissError: () => {
        setErrorMessage(null);
      },
    }),
    [extraction, revision, published, isSending, errorMessage, sendToFigma, applyLayerNames],
  );

  return <DesignContext value={value}>{children}</DesignContext>;
}
