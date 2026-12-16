import { describe, expect, it } from "vitest";
import type { NameSuggestion } from "@/types";
import { acceptedNames, progressLabel, withToggled } from "./layer-naming";

function suggestion(id: string, after: string): NameSuggestion {
  return { id, before: "div", after };
}

describe("progressLabel", () => {
  it("has no part numbers before the first request or for a single request", () => {
    const plain = "Asking the local model for names…";

    expect(progressLabel(null, 0)).toBe(plain);
    expect(progressLabel({ answeredRequests: 0, totalRequests: 1 }, 0)).toBe(plain);
  });

  it("counts the request that is being answered and the names that arrived", () => {
    expect(progressLabel({ answeredRequests: 1, totalRequests: 4 }, 18)).toBe(
      "Asking the local model for names… part 2 of 4, 18 names so far",
    );
    expect(progressLabel({ answeredRequests: 1, totalRequests: 4 }, 1)).toBe(
      "Asking the local model for names… part 2 of 4, 1 name so far",
    );
  });

  it("stays on the last part once every request is answered", () => {
    expect(progressLabel({ answeredRequests: 4, totalRequests: 4 }, 70)).toBe(
      "Asking the local model for names… part 4 of 4, 70 names so far",
    );
  });
});

describe("acceptedNames", () => {
  it("maps each layer id to its new name", () => {
    const suggestions = [suggestion("a", "Header"), suggestion("b", "Pricing card")];

    expect(acceptedNames(suggestions, [])).toEqual({ a: "Header", b: "Pricing card" });
  });

  it("leaves out the rejected suggestions", () => {
    const suggestions = [suggestion("a", "Header"), suggestion("b", "Pricing card")];

    expect(acceptedNames(suggestions, ["a"])).toEqual({ b: "Pricing card" });
  });
});

describe("withToggled", () => {
  it("rejects a suggestion that was accepted", () => {
    expect(withToggled(["a"], "b")).toEqual(["a", "b"]);
  });

  it("accepts a suggestion that was rejected", () => {
    expect(withToggled(["a", "b"], "a")).toEqual(["b"]);
  });
});
