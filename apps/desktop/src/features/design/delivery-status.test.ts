import { describe, expect, it } from "vitest";
import type { BridgeStatus, PluginAck } from "@/types";
import { describeDelivery, describePluginConnection } from "./delivery-status";

const NOW = 1_000_000;
const PUBLISHED = { etag: '"abc"', port: 48123 };

function status(overrides: Partial<BridgeStatus> = {}): BridgeStatus {
  return { port: 48123, lastSeenAt: null, lastAck: null, ...overrides };
}

function ack(overrides: Partial<PluginAck> = {}): PluginAck {
  return { treeEtag: '"abc"', nodeCount: 42, warnings: [], error: null, ...overrides };
}

function connectionSeen(millisecondsAgo: number): string {
  return describePluginConnection({
    status: status({ lastSeenAt: NOW - millisecondsAgo }),
    checkedAt: NOW,
  });
}

describe("describePluginConnection", () => {
  it("says it is still checking before the first answer", () => {
    expect(describePluginConnection({ status: null, checkedAt: NOW })).toBe(
      "Checking the Figma plugin…",
    );
  });

  it("explains that the plugin cannot connect when no port was free", () => {
    const connection = { status: status({ port: null }), checkedAt: NOW };

    expect(describePluginConnection(connection)).toMatch(/cannot connect/);
  });

  it("names the port while the plugin has not connected yet", () => {
    const connection = { status: status({ port: 48124 }), checkedAt: NOW };

    expect(describePluginConnection(connection)).toBe("Waiting for the Figma plugin on port 48124");
  });

  it.each([
    [2_000, "Figma plugin connected"],
    [12_000, "Figma plugin last seen 12 s ago"],
    [180_000, "Figma plugin last seen 3 min ago"],
    [7_200_000, "Figma plugin last seen over an hour ago"],
  ])("describes a plugin seen %d ms ago", (millisecondsAgo, description) => {
    expect(connectionSeen(millisecondsAgo)).toBe(description);
  });

  it("treats a clock that ran backwards as just seen", () => {
    expect(connectionSeen(-5_000)).toBe("Figma plugin connected");
  });
});

describe("describeDelivery", () => {
  it("says nothing before anything was sent", () => {
    expect(describeDelivery(null, ack())).toBeNull();
  });

  it("waits for the plugin after sending", () => {
    expect(describeDelivery(PUBLISHED, null)).toBe("Sent, waiting for the plugin");
  });

  it("ignores a report about an older design", () => {
    const olderReport = ack({ treeEtag: '"older"' });

    expect(describeDelivery(PUBLISHED, olderReport)).toBe("Sent, waiting for the plugin");
  });

  it("reports how many layers the plugin built", () => {
    expect(describeDelivery(PUBLISHED, ack())).toBe("Built in Figma: 42 layers");
  });

  it("passes on the plugin's error", () => {
    const failedReport = ack({ error: "A font is missing." });

    expect(describeDelivery(PUBLISHED, failedReport)).toBe(
      "The plugin could not build it: A font is missing.",
    );
  });
});
