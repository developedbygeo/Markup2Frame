import { describe, expect, it } from "vitest";
import { decodeBase64 } from "./base64";

describe("decodeBase64", () => {
  it("returns the original bytes", () => {
    expect(Array.from(decodeBase64("aGk="))).toEqual([104, 105]);
  });

  it("keeps bytes that are not text on their own", () => {
    const firstHalfOfEuroSign = "4oI=";

    expect(Array.from(decodeBase64(firstHalfOfEuroSign))).toEqual([0xe2, 0x82]);
  });

  it("returns no bytes for an empty chunk", () => {
    expect(decodeBase64("")).toHaveLength(0);
  });
});
