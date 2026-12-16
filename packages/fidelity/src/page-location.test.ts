import path from "node:path";
import { describe, expect, it } from "vitest";
import { locatePage } from "./page-location.ts";

const FIXTURES_FOLDER = path.resolve(import.meta.dirname, "../../../fixtures");

describe("locatePage", () => {
  it("finds a fixture by its folder name", () => {
    expect(locatePage("card", FIXTURES_FOLDER)).toEqual({
      name: "card",
      filePath: path.join(FIXTURES_FOLDER, "card", "index.html"),
    });
  });

  it("finds the index page of a folder given by path", () => {
    const folder = path.join(FIXTURES_FOLDER, "button");

    expect(locatePage(folder, FIXTURES_FOLDER)).toEqual({
      name: "button",
      filePath: path.join(folder, "index.html"),
    });
  });

  it("names a page given as a file after its folder", () => {
    const file = path.join(FIXTURES_FOLDER, "button", "index.html");

    expect(locatePage(file, FIXTURES_FOLDER)).toEqual({ name: "button", filePath: file });
  });

  it("finds nothing for a name that is neither a fixture nor a path", () => {
    expect(locatePage("no-such-fixture", FIXTURES_FOLDER)).toBeNull();
  });

  it("finds nothing for a folder without an index page", () => {
    expect(locatePage(FIXTURES_FOLDER, FIXTURES_FOLDER)).toBeNull();
  });
});
