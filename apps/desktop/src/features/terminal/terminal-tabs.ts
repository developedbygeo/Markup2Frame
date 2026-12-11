import type { TerminalTabContent, TerminalTabs, TerminalTabsEvent } from "@/types";
import { SHELL_PRESET, tabForPreset } from "./terminal-presets";

const NO_TABS: TerminalTabs = { tabs: [], activeKey: null, nextKey: 1 };

export function tabsWithOneShell(): TerminalTabs {
  return openTab(NO_TABS, tabForPreset(SHELL_PRESET));
}

export function reduceTerminalTabs(state: TerminalTabs, event: TerminalTabsEvent): TerminalTabs {
  switch (event.type) {
    case "opened":
      return openTab(state, event.tab);
    case "closed":
      return closeTab(state, event.key);
    case "activated":
      return state.tabs.some((tab) => tab.key === event.key)
        ? { ...state, activeKey: event.key }
        : state;
  }
}

function openTab(state: TerminalTabs, content: TerminalTabContent): TerminalTabs {
  const tab = { ...content, key: state.nextKey };

  return { tabs: [...state.tabs, tab], activeKey: tab.key, nextKey: state.nextKey + 1 };
}

function closeTab(state: TerminalTabs, key: number): TerminalTabs {
  const closedIndex = state.tabs.findIndex((tab) => tab.key === key);
  if (closedIndex === -1) {
    return state;
  }

  const tabs = state.tabs.filter((tab) => tab.key !== key);
  if (state.activeKey !== key) {
    return { ...state, tabs };
  }
  const neighbour = tabs[closedIndex] ?? tabs[closedIndex - 1];
  return { ...state, tabs, activeKey: neighbour?.key ?? null };
}
