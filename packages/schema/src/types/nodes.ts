import type { z } from "zod";
import type {
  frameWithoutChildrenSchema,
  rectNodeSchema,
  rootFrameSchema,
  svgNodeSchema,
  textNodeSchema,
} from "../schemas/nodes.ts";

export type TextNode = z.infer<typeof textNodeSchema>;
export type SvgNode = z.infer<typeof svgNodeSchema>;
export type RectNode = z.infer<typeof rectNodeSchema>;
export type FrameNode = z.infer<typeof frameWithoutChildrenSchema> & { children: Node[] };
export type Node = FrameNode | TextNode | SvgNode | RectNode;
export type RootFrame = z.infer<typeof rootFrameSchema>;
