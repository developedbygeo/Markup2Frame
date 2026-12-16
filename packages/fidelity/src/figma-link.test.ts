import { describe, expect, it } from "vitest";
import { parseFigmaLink } from "./figma-link.ts";

describe("parseFigmaLink", () => {
  it("reads the file key and node id from a copied frame link", () => {
    const link = "https://www.figma.com/design/AbC123xyz/Landing-page?node-id=12-345&t=abc";

    expect(parseFigmaLink(link)).toEqual({ fileKey: "AbC123xyz", nodeId: "12:345" });
  });

  it("accepts the older file links and node ids written with a colon", () => {
    const link = "https://figma.com/file/AbC123xyz/Landing?node-id=1%3A2";

    expect(parseFigmaLink(link)).toEqual({ fileKey: "AbC123xyz", nodeId: "1:2" });
  });

  it.each([
    ["a link without a selected frame", "https://www.figma.com/design/AbC123xyz/Landing"],
    ["a link to another site", "https://example.com/design/AbC123xyz/Landing?node-id=1-2"],
    ["a link that is not https", "http://www.figma.com/design/AbC123xyz/Landing?node-id=1-2"],
    ["a link to something that is not a file", "https://www.figma.com/board/AbC?node-id=1-2"],
    ["a node id that is not a pair of numbers", "https://www.figma.com/design/AbC/L?node-id=x"],
    ["text that is not a link", "AbC123xyz 1:2"],
  ])("rejects %s", (_reason, link) => {
    expect(parseFigmaLink(link)).toBeNull();
  });
});
