import { describe, expect, it } from "vitest";
import type { NamingInput } from "../types/index.ts";
import { nameForElement, nameForText } from "./naming.ts";

function element(overrides: Partial<NamingInput> = {}): NamingInput {
  return { ariaLabel: null, id: "", classes: [], tag: "div", ...overrides };
}

describe("nameForElement", () => {
  it("prefers the aria label", () => {
    const input = element({ ariaLabel: "Close dialog", id: "close", classes: ["button"] });

    expect(nameForElement(input)).toBe("Close dialog");
  });

  it("uses the id when there is no aria label", () => {
    expect(nameForElement(element({ id: "hero", classes: ["section"] }))).toBe("#hero");
  });

  it("uses the tag and first class when there is no id", () => {
    expect(nameForElement(element({ classes: ["card", "elevated"] }))).toBe("div.card");
  });

  it("falls back to the tag", () => {
    expect(nameForElement(element({ ariaLabel: "  " }))).toBe("div");
  });
});

describe("nameForText", () => {
  it("uses short text as is", () => {
    expect(nameForText("Get started")).toBe("Get started");
  });

  it("shortens long text to at most 40 characters with an ellipsis", () => {
    const name = nameForText("A short paragraph that wraps onto more than one line");

    expect(name).toBe("A short paragraph that wraps onto more…");
    expect(name.length).toBeLessThanOrEqual(40);
  });
});
