import type { FrameNode } from "@markup2frame/schema/types";

export interface NamingInput {
  ariaLabel: string | null;
  id: string;
  classes: string[];
  tag: string;
}

export type BoxVisuals = Pick<
  FrameNode,
  "fills" | "strokes" | "radius" | "effects" | "opacity" | "blendMode"
>;

export type NodeIdentity = Pick<FrameNode, "id" | "name" | "source">;

export type PseudoElementName = "::before" | "::after";

export type PseudoContent =
  { kind: "none" } | { kind: "text"; text: string } | { kind: "unsupported" };

export interface PseudoElementCopy {
  host: Element;
  name: PseudoElementName;
  text: string;
  declarations: [property: string, value: string][];
}
