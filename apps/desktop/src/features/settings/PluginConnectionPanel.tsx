import { useEffect, useState } from "react";
import { errorMessageOf } from "@/api/backend-error";
import { getBridgeToken, regenerateBridgeToken } from "@/api/bridge-token";
import { copyText } from "@/api/clipboard";
import { getBridgeStatus } from "@/api/design";
import { Button } from "@/components/ui/button";
import type { BridgeToken } from "@/types";
import { describePort, maskToken } from "./bridge-token";

function shownToken(token: BridgeToken | null, isRevealed: boolean): string {
  if (token === null) {
    return "Loading…";
  }
  return isRevealed ? token.value : maskToken(token.value);
}

export function PluginConnectionPanel() {
  const [token, setToken] = useState<BridgeToken | null>(null);
  const [port, setPort] = useState<number | null | undefined>(undefined);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isConfirmingRegenerate, setIsConfirmingRegenerate] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let isShown = true;
    const showError = (thrown: unknown): void => {
      if (isShown) {
        setNotice(errorMessageOf(thrown));
      }
    };

    getBridgeToken().then((loaded) => {
      if (isShown) {
        setToken(loaded);
      }
    }, showError);
    getBridgeStatus().then((status) => {
      if (isShown) {
        setPort(status.port);
      }
    }, showError);

    return () => {
      isShown = false;
    };
  }, []);

  const copyToken = async (): Promise<void> => {
    if (token === null) {
      return;
    }
    try {
      await copyText(token.value);
      setNotice("Token copied. Paste it into the Figma plugin.");
    } catch {
      setNotice("The token could not be copied. Show it and copy it by hand.");
    }
  };

  const regenerate = async (): Promise<void> => {
    try {
      setToken(await regenerateBridgeToken());
      setIsConfirmingRegenerate(false);
      setNotice("New token created. Paste it into the Figma plugin; the old one no longer works.");
    } catch (thrown) {
      setNotice(errorMessageOf(thrown));
    }
  };

  return (
    <section aria-labelledby="plugin-connection-heading" className="flex flex-col gap-3">
      <h3 id="plugin-connection-heading" className="text-sm font-semibold">
        Figma plugin connection
      </h3>

      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
        <dt className="text-muted-foreground">Port</dt>
        <dd>{describePort(port)}</dd>
        <dt className="text-muted-foreground">Token</dt>
        <dd className="truncate font-mono text-xs">{shownToken(token, isRevealed)}</dd>
      </dl>

      {token?.isSaved === false && (
        <p className="text-sm text-amber-700">
          The system keychain is not available, so this token only lasts until the app closes.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={token === null}
          aria-pressed={isRevealed}
          onClick={() => {
            setIsRevealed((revealed) => !revealed);
          }}
        >
          {isRevealed ? "Hide" : "Show"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={token === null}
          onClick={() => void copyToken()}
        >
          Copy
        </Button>
        {isConfirmingRegenerate ? (
          <>
            <Button type="button" variant="destructive" size="sm" onClick={() => void regenerate()}>
              Replace the token
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setIsConfirmingRegenerate(false);
              }}
            >
              Keep it
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={token === null}
            onClick={() => {
              setIsConfirmingRegenerate(true);
            }}
          >
            Regenerate…
          </Button>
        )}
      </div>

      {isConfirmingRegenerate && (
        <p className="text-sm text-muted-foreground">
          The plugin will stop connecting until you paste the new token into it.
        </p>
      )}
      {notice !== null && (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      )}
    </section>
  );
}
