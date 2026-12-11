import type { BridgeConnection, PluginAck, Published } from "@/types";
import { countLabel } from "./design-summary";

const CONNECTED_WITHIN_MILLISECONDS = 5_000;
const MILLISECONDS_PER_SECOND = 1_000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;

export function describePluginConnection(connection: BridgeConnection): string {
  const { status, checkedAt } = connection;
  if (status === null) {
    return "Checking the Figma plugin…";
  }
  if (status.port === null) {
    return "Figma plugin cannot connect: ports 48123–48126 are in use";
  }
  if (status.lastSeenAt === null) {
    return `Waiting for the Figma plugin on port ${status.port}`;
  }

  const elapsed = Math.max(0, checkedAt - status.lastSeenAt);
  if (elapsed < CONNECTED_WITHIN_MILLISECONDS) {
    return "Figma plugin connected";
  }
  return `Figma plugin last seen ${describeElapsed(elapsed)} ago`;
}

export function describeDelivery(
  published: Published | null,
  ack: PluginAck | null,
): string | null {
  if (published === null) {
    return null;
  }
  if (ack?.treeEtag !== published.etag) {
    return "Sent, waiting for the plugin";
  }
  if (ack.error !== null) {
    return `The plugin could not build it: ${ack.error}`;
  }
  return `Built in Figma: ${countLabel(ack.nodeCount, "layer")}`;
}

function describeElapsed(elapsedInMilliseconds: number): string {
  const seconds = Math.floor(elapsedInMilliseconds / MILLISECONDS_PER_SECOND);
  if (seconds < SECONDS_PER_MINUTE) {
    return `${seconds} s`;
  }

  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);
  if (minutes < MINUTES_PER_HOUR) {
    return `${minutes} min`;
  }
  return "over an hour";
}
