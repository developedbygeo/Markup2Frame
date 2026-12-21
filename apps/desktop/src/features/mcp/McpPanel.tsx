import { useEffect, useState } from "react";
import { errorMessageOf } from "@/api/backend-error";
import { copyText } from "@/api/clipboard";
import { addMcpToWorkspace, getMcpLaunch } from "@/api/mcp";
import { isProgramInstalled } from "@/api/terminal";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/features/workspace/use-workspace";
import type { McpLaunch, McpSnippet } from "@/types";
import { mcpSnippets } from "./mcp-snippets";

const SERVER_RUNTIME = "node";

export function McpPanel() {
  const { workspace } = useWorkspace();
  const [launch, setLaunch] = useState<McpLaunch | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isRuntimeMissing, setIsRuntimeMissing] = useState(false);

  useEffect(() => {
    let isShown = true;
    getMcpLaunch().then(
      (loaded) => {
        if (isShown) {
          setLaunch(loaded);
        }
      },
      (thrown: unknown) => {
        if (isShown) {
          setNotice(errorMessageOf(thrown));
        }
      },
    );
    isProgramInstalled(SERVER_RUNTIME).then(
      (isInstalled) => {
        if (isShown) {
          setIsRuntimeMissing(!isInstalled);
        }
      },
      () => undefined,
    );
    return () => {
      isShown = false;
    };
  }, []);

  const copySnippet = async (snippet: McpSnippet): Promise<void> => {
    try {
      await copyText(snippet.text);
      setNotice(`Copied the ${snippet.agent} configuration.`);
    } catch {
      setNotice("That could not be copied. Select the text and copy it by hand.");
    }
  };

  const addToWorkspace = async (): Promise<void> => {
    try {
      await addMcpToWorkspace();
      setNotice(
        "Added to .mcp.json in this workspace. Claude Code started in the terminal will ask to use it.",
      );
    } catch (thrown) {
      setNotice(errorMessageOf(thrown));
    }
  };

  return (
    <section aria-labelledby="mcp-heading" className="flex flex-col gap-3">
      <h3 id="mcp-heading" className="text-sm font-semibold">
        MCP server for agents
      </h3>
      <p className="text-sm text-muted-foreground">
        Lets an agent convert the open workspace or a page of its own, inspect the result, take a
        screenshot and send it to Figma. The server comes with this app and is run by Node.js. It
        only works while this app is running, and it reads the bridge token from the keychain; no
        token is written to these files.
      </p>
      {isRuntimeMissing && (
        <p className="text-sm text-amber-700">
          Node.js was not found on this computer. Install Node.js 20 or newer, then restart the app;
          the agent cannot start the server without it.
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          disabled={workspace === null || launch === null}
          onClick={() => void addToWorkspace()}
        >
          Add to this workspace
        </Button>
        <p className="text-xs text-muted-foreground">
          Writes .mcp.json into the workspace folder, keeping any servers already listed there.
        </p>
      </div>

      {launch !== null &&
        mcpSnippets(launch).map((snippet) => (
          <SnippetBlock
            key={snippet.id}
            snippet={snippet}
            onCopy={() => void copySnippet(snippet)}
          />
        ))}

      {notice !== null && (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      )}
    </section>
  );
}

interface SnippetBlockProps {
  snippet: McpSnippet;
  onCopy: () => void;
}

function SnippetBlock({ snippet, onCopy }: SnippetBlockProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm">
          <span className="font-medium">{snippet.agent}</span>{" "}
          <span className="text-muted-foreground">{snippet.where}</span>
        </p>
        <Button type="button" variant="outline" size="sm" onClick={onCopy}>
          Copy
        </Button>
      </div>
      <pre
        aria-label={`${snippet.agent} configuration`}
        className="max-h-40 overflow-auto rounded-md border bg-muted p-2 text-xs whitespace-pre-wrap break-all"
      >
        {snippet.text}
      </pre>
    </div>
  );
}
