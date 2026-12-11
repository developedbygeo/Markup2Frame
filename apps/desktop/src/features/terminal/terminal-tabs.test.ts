import { describe, expect, it } from "vitest";
import type { TerminalTabs, TerminalTabsEvent } from "@/types";
import { AGENT_PRESETS, SHELL_PRESET, tabForPreset } from "./terminal-presets";
import { reduceTerminalTabs, tabsWithOneShell } from "./terminal-tabs";

const [CLAUDE_PRESET] = AGENT_PRESETS;

function after(...events: TerminalTabsEvent[]): TerminalTabs {
  return events.reduce(reduceTerminalTabs, tabsWithOneShell());
}

function opened(preset = SHELL_PRESET): TerminalTabsEvent {
  return { type: "opened", tab: tabForPreset(preset) };
}

function titlesOf(state: TerminalTabs): string[] {
  return state.tabs.map((tab) => tab.title);
}

describe("terminal tabs", () => {
  it("starts with one active shell that runs no command", () => {
    const state = tabsWithOneShell();

    expect(state.tabs).toEqual([
      { key: 1, title: "Shell", startupCommand: null, localEndpoint: null },
    ]);
    expect(state.activeKey).toBe(1);
  });

  it("opens an agent tab that starts the agent and makes it active", () => {
    const state = after(opened(CLAUDE_PRESET));

    expect(state.tabs.at(-1)).toEqual({
      key: 2,
      title: "Claude Code",
      startupCommand: "claude",
      localEndpoint: null,
    });
    expect(state.activeKey).toBe(2);
  });

  it("keeps the local server address of a tab that runs on a local model", () => {
    const localTab = {
      title: "Claude Code · local",
      startupCommand: "claude --model google/gemma-4-e4b",
      localEndpoint: "http://localhost:1234",
    };

    const state = after({ type: "opened", tab: localTab });

    expect(state.tabs.at(-1)).toEqual({ ...localTab, key: 2 });
  });

  it("switches to a tab that is open", () => {
    expect(after(opened(), { type: "activated", key: 1 }).activeKey).toBe(1);
  });

  it("ignores a switch to a tab that is not open", () => {
    expect(after({ type: "activated", key: 9 }).activeKey).toBe(1);
  });

  it("moves to the next tab when the active one closes", () => {
    const state = after(
      opened(CLAUDE_PRESET),
      opened(),
      { type: "activated", key: 2 },
      {
        type: "closed",
        key: 2,
      },
    );

    expect(titlesOf(state)).toEqual(["Shell", "Shell"]);
    expect(state.activeKey).toBe(3);
  });

  it("moves to the previous tab when the last one closes", () => {
    expect(after(opened(), { type: "closed", key: 2 }).activeKey).toBe(1);
  });

  it("keeps the active tab when another one closes", () => {
    expect(after(opened(), { type: "closed", key: 1 }).activeKey).toBe(2);
  });

  it("has no active tab after the only one closes", () => {
    const state = after({ type: "closed", key: 1 });

    expect(state.tabs).toEqual([]);
    expect(state.activeKey).toBeNull();
  });

  it("never reuses the key of a closed tab", () => {
    const state = after({ type: "closed", key: 1 }, opened());

    expect(state.tabs.map((tab) => tab.key)).toEqual([2]);
  });
});
