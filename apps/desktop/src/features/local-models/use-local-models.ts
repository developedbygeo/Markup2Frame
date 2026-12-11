import { useCallback, useEffect, useState } from "react";
import { errorMessageOf } from "@/api/backend-error";
import { listLocalModels } from "@/api/local-models";
import type { LocalModelsQuery, LocalModelsState } from "@/types";

interface AttemptOutcome {
  attempt: number;
  state: LocalModelsState;
}

const LOADING: LocalModelsState = { status: "loading" };

export function useLocalModels(endpoint: string): LocalModelsQuery {
  const [attempt, setAttempt] = useState(1);
  const [outcome, setOutcome] = useState<AttemptOutcome | null>(null);

  useEffect(() => {
    let isLatestAttempt = true;
    const finish = (state: LocalModelsState): void => {
      if (isLatestAttempt) {
        setOutcome({ attempt, state });
      }
    };

    listLocalModels(endpoint).then(
      (models) => {
        finish({ status: "ready", models });
      },
      (thrown: unknown) => {
        finish({ status: "failed", errorMessage: errorMessageOf(thrown) });
      },
    );

    return () => {
      isLatestAttempt = false;
    };
  }, [endpoint, attempt]);

  const retry = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  return { state: outcome?.attempt === attempt ? outcome.state : LOADING, retry };
}
