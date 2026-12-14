import { describe, expect, it } from "vitest";
import { externalLink } from "./link.ts";

describe("externalLink", () => {
  it.each(["https://example.com/pricing", "http://example.com", "mailto:hello@example.com"])(
    "keeps %s",
    (href) => {
      expect(externalLink(href)).toBe(href);
    },
  );

  it("trims the address", () => {
    expect(externalLink("  https://example.com  ")).toBe("https://example.com");
  });

  it.each([
    "#",
    "#pricing",
    "/pricing",
    "pricing.html",
    "javascript:void(0)",
    "https://",
    "",
    null,
  ])("drops %j, which leads nowhere outside the page", (href) => {
    expect(externalLink(href)).toBeUndefined();
  });
});
