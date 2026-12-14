import { describe, expect, it } from "vitest";
import { supportedHyperlink } from "./hyperlink.ts";

describe("supportedHyperlink", () => {
  it.each(["https://example.com", "http://example.com/a?b=c", "mailto:hello@example.com"])(
    "keeps %s",
    (link) => {
      expect(supportedHyperlink(link)).toBe(link);
    },
  );

  it.each(["#", "#section", "/pricing", "about.html", "javascript:alert(1)", "", undefined])(
    "drops %j, which Figma would reject",
    (link) => {
      expect(supportedHyperlink(link)).toBeNull();
    },
  );
});
