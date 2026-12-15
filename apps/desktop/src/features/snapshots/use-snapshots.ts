import { useCallback, useState } from "react";
import { errorMessageOf } from "@/api/backend-error";
import { listSnapshots, restoreSnapshot } from "@/api/snapshots";
import type { Snapshot, SnapshotList } from "@/types";

export function useSnapshots(): SnapshotList {
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [loadedAt, setLoadedAt] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      setSnapshots(await listSnapshots());
      setLoadedAt(Date.now());
      setErrorMessage(null);
    } catch (thrown) {
      setErrorMessage(errorMessageOf(thrown));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const restore = useCallback(
    async (id: string) => {
      setRestoringId(id);
      try {
        await restoreSnapshot(id);
        await load();
      } catch (thrown) {
        setErrorMessage(errorMessageOf(thrown));
      } finally {
        setRestoringId(null);
      }
    },
    [load],
  );

  return { snapshots, loadedAt, isLoading, restoringId, errorMessage, load, restore };
}
