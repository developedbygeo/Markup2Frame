import { describe, expect, it } from "vitest";
import { parseOverlayMessage } from "./messages.ts";
import { inspectedNode } from "./testing/builders.ts";

describe("parseOverlayMessage", () => {
  it("reads the three messages the app sends", () => {
    const inspect = { type: "m2f:inspect", nodes: [inspectedNode()], scale: 0.5 };
    const focus = { type: "m2f:focus", nodeId: "n7" };
    const stop = { type: "m2f:stop" };

    expect(parseOverlayMessage(inspect)).toEqual(inspect);
    expect(parseOverlayMessage(focus)).toEqual(focus);
    expect(parseOverlayMessage(stop)).toEqual(stop);
  });

  it.each([
    ["nothing", null],
    ["text", "m2f:stop"],
    ["a message from the page itself", { type: "resize", height: 900 }],
    ["a focus without a layer", { type: "m2f:focus" }],
    ["a scale of zero", { type: "m2f:inspect", nodes: [], scale: 0 }],
    ["layers that are not a list", { type: "m2f:inspect", nodes: "all", scale: 1 }],
    [
      "a layer without a size",
      { type: "m2f:inspect", nodes: [{ ...inspectedNode(), width: undefined }], scale: 1 },
    ],
    [
      "a layer whose details are not text",
      { type: "m2f:inspect", nodes: [{ ...inspectedNode(), details: [42] }], scale: 1 },
    ],
  ])("ignores %s", (_description, data) => {
    expect(parseOverlayMessage(data)).toBeNull();
  });
});
