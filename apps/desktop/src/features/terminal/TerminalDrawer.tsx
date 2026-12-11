import { PlusIcon, XIcon } from "lucide-react";
import { useReducer, useState } from "react";
import { errorMessageOf } from "@/api/backend-error";
import { isProgramInstalled } from "@/api/terminal";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Button } from "@/components/ui/button";
import type { TerminalPreset } from "@/types";
import { cn } from "@/lib/utils";
import { AGENT_PRESETS, missingProgramHint, SHELL_PRESET } from "./terminal-presets";
import { reduceTerminalTabs, tabsWithOneShell } from "./terminal-tabs";
import { TerminalView } from "./TerminalView";

export function TerminalDrawer() {
  const [state, dispatch] = useReducer(reduceTerminalTabs, undefined, tabsWithOneShell);
  const [notice, setNotice] = useState<string | null>(null);

  const openPreset = async (preset: TerminalPreset): Promise<void> => {
    try {
      const canStart = preset.program === null || (await isProgramInstalled(preset.program));
      if (canStart) {
        setNotice(null);
        dispatch({ type: "opened", preset });
      } else {
        setNotice(missingProgramHint(preset));
      }
    } catch (thrown) {
      setNotice(errorMessageOf(thrown));
    }
  };

  return (
    <section aria-label="Terminal" className="flex h-full min-h-0 flex-col bg-background">
      <header className="flex h-8 shrink-0 items-center gap-1 border-b px-2">
        <div role="tablist" aria-label="Terminals" className="flex min-w-0 items-center gap-1">
          {state.tabs.map((tab) => {
            const isActive = tab.key === state.activeKey;
            return (
              <div
                key={tab.key}
                className={cn(
                  "flex items-center rounded-sm text-xs",
                  isActive ? "bg-accent font-medium" : "text-muted-foreground",
                )}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className="px-2 py-1"
                  onClick={() => {
                    dispatch({ type: "activated", key: tab.key });
                  }}
                >
                  {tab.title}
                </button>
                <button
                  type="button"
                  aria-label={`Close ${tab.title}`}
                  className="rounded-sm p-1 hover:bg-background"
                  onClick={() => {
                    dispatch({ type: "closed", key: tab.key });
                  }}
                >
                  <XIcon className="size-3" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          {[SHELL_PRESET, ...AGENT_PRESETS].map((preset) => (
            <Button
              key={preset.id}
              variant="ghost"
              size="sm"
              className="h-6 gap-1 px-2 text-xs"
              onClick={() => void openPreset(preset)}
            >
              <PlusIcon className="size-3" />
              {preset.label}
            </Button>
          ))}
        </div>
      </header>

      {notice !== null && (
        <div className="border-b p-2">
          <ErrorBanner
            message={notice}
            onDismiss={() => {
              setNotice(null);
            }}
          />
        </div>
      )}

      <div className="min-h-0 flex-1">
        {state.tabs.length === 0 && (
          <p className="p-3 text-sm text-muted-foreground">
            No terminal is open. Start one with the buttons above.
          </p>
        )}
        {state.tabs.map((tab) => (
          <TerminalView
            key={tab.key}
            startupCommand={tab.startupCommand}
            isActive={tab.key === state.activeKey}
          />
        ))}
      </div>
    </section>
  );
}
