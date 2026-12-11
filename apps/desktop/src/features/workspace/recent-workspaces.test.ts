import { describe, expect, it } from "vitest";
import type { WorkspaceInfo } from "@/types";
import {
  loadRecentWorkspaces,
  parseRecentWorkspaces,
  saveRecentWorkspaces,
  withMostRecent,
} from "./recent-workspaces";

function workspace(name: string): WorkspaceInfo {
  return { name, path: `C:/designs/${name}` };
}

function memoryStorage(): Pick<Storage, "getItem" | "setItem"> {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

describe("withMostRecent", () => {
  it("puts the opened workspace first", () => {
    const recent = withMostRecent([workspace("older")], workspace("newer"));

    expect(recent.map((entry) => entry.name)).toEqual(["newer", "older"]);
  });

  it("moves a workspace that was already listed to the front without repeating it", () => {
    const listed = [workspace("first"), workspace("second")];

    const recent = withMostRecent(listed, workspace("second"));

    expect(recent.map((entry) => entry.name)).toEqual(["second", "first"]);
  });

  it("keeps at most eight workspaces", () => {
    const eightListed = Array.from({ length: 8 }, (_, index) => workspace(`w${index}`));

    const recent = withMostRecent(eightListed, workspace("newest"));

    expect(recent).toHaveLength(8);
    expect(recent.at(-1)?.name).toBe("w6");
  });
});

describe("parseRecentWorkspaces", () => {
  it("reads a saved list", () => {
    const saved = JSON.stringify([workspace("landing")]);

    expect(parseRecentWorkspaces(saved)).toEqual([workspace("landing")]);
  });

  it.each([null, "", "not json", '{"name":"x"}', '[{"name":1,"path":2}]'])(
    "returns an empty list for %j",
    (saved) => {
      expect(parseRecentWorkspaces(saved)).toEqual([]);
    },
  );
});

describe("saving and loading", () => {
  it("gets back the list that was saved", () => {
    const storage = memoryStorage();
    const recent = [workspace("landing"), workspace("pricing")];

    saveRecentWorkspaces(storage, recent);

    expect(loadRecentWorkspaces(storage)).toEqual(recent);
  });

  it("starts empty when nothing was saved", () => {
    expect(loadRecentWorkspaces(memoryStorage())).toEqual([]);
  });
});
