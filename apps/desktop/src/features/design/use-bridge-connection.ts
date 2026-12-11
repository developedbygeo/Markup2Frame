import { useEffect, useState } from "react";
import { getBridgeStatus, onPluginAck } from "@/api/design";
import type { BridgeConnection } from "@/types";

const POLL_INTERVAL_IN_MILLISECONDS = 2_000;

export function useBridgeConnection(): BridgeConnection {
  const [connection, setConnection] = useState<BridgeConnection>({ status: null, checkedAt: 0 });

  useEffect(() => {
    let isWatching = true;

    const refresh = (): void => {
      void getBridgeStatus().then(
        (status) => {
          if (isWatching) {
            setConnection({ status, checkedAt: Date.now() });
          }
        },
        () => undefined,
      );
    };

    refresh();
    const polling = setInterval(refresh, POLL_INTERVAL_IN_MILLISECONDS);
    const listening = onPluginAck(refresh);

    return () => {
      isWatching = false;
      clearInterval(polling);
      void listening.then((stopListening) => {
        stopListening();
      });
    };
  }, []);

  return connection;
}
