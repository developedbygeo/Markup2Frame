import { useState } from "react";
import { BuildStatus } from "./BuildStatus.tsx";
import { ConnectTab } from "./ConnectTab.tsx";
import { PasteTab } from "./PasteTab.tsx";
import { PreferencesPanel } from "./PreferencesPanel.tsx";
import { isBusy } from "./ui-state.ts";
import { usePlugin } from "./use-plugin.ts";

type TabName = "connect" | "paste";

const TAB_LABELS: Record<TabName, string> = { connect: "Connect", paste: "Paste JSON" };

export function App() {
  const plugin = usePlugin();
  const [activeTab, setActiveTab] = useState<TabName>("connect");
  const busy = isBusy(plugin.state);

  return (
    <main className="stack">
      <div role="tablist" className="tabs">
        {(Object.keys(TAB_LABELS) as TabName[]).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={tab === activeTab}
            onClick={() => {
              setActiveTab(tab);
            }}
          >
            {TAB_LABELS[tab]}
          </button>
        ))}
      </div>

      {activeTab === "connect" ? (
        <ConnectTab
          connection={plugin.state.connection}
          notice={plugin.state.connectionNotice}
          isBusy={busy}
          onEdit={plugin.editConnection}
          onPull={plugin.pullLatest}
        />
      ) : (
        <PasteTab isBusy={busy} onBuild={plugin.buildPasted} />
      )}

      <PreferencesPanel
        preferences={plugin.state.preferences}
        isBusy={busy}
        onEdit={plugin.editPreferences}
      />

      <BuildStatus phase={plugin.state.phase} />
    </main>
  );
}
