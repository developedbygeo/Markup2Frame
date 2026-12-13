import { describe, expect, it } from "vitest";
import { describePort, maskToken } from "./bridge-token";

describe("maskToken", () => {
  it("hides everything except the last four characters", () => {
    expect(maskToken("abcdefghij")).toBe("••••••ghij");
  });

  it("hides a very short token completely", () => {
    expect(maskToken("abcd")).toBe("••••");
  });

  it("keeps the length, so the field does not jump when revealed", () => {
    expect(maskToken("x".repeat(43))).toHaveLength(43);
  });
});

describe("describePort", () => {
  it("shows the port the plugin should use", () => {
    expect(describePort(48124)).toBe("48124");
  });

  it("explains when no port was free", () => {
    expect(describePort(null)).toMatch(/Not available/);
  });

  it("says it is checking before the first answer", () => {
    expect(describePort(undefined)).toBe("Checking…");
  });
});
