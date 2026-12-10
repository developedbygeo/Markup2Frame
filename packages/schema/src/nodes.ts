import { z } from "zod";
import { autoLayoutSchema, gridCellSchema, sizingSchema } from "./layout.ts";
import { blendModeSchema, effectSchema, paintSchema, strokeSchema } from "./paint.ts";
import { fourLengthsSchema, lengthSchema, ratioSchema } from "./primitives.ts";
import { findRunCoverageProblem, textRunSchema } from "./text.ts";

const nodeSourceSchema = z.object({
  tag: z.string(),
  classes: z.array(z.string()).optional(),
  selector: z.string().optional(),
});

const baseNodeFields = {
  id: z.string().min(1),
  name: z.string(),
  x: z.number(),
  y: z.number(),
  width: lengthSchema,
  height: lengthSchema,
  rotation: z.number().optional(),
  opacity: ratioSchema.optional(),
  visible: z.boolean().optional(),
  blendMode: blendModeSchema.optional(),
  effects: z.array(effectSchema).optional(),
  source: nodeSourceSchema.optional(),
  sizing: sizingSchema.optional(),
  layoutPositioning: z.enum(["AUTO", "ABSOLUTE"]).optional(),
  layoutGrow: z.number().min(0).optional(),
  gridCell: gridCellSchema.optional(),
};

export const textNodeSchema = z
  .object({
    ...baseNodeFields,
    type: z.literal("TEXT"),
    characters: z.string(),
    autoResize: z.enum(["NONE", "WIDTH_AND_HEIGHT", "HEIGHT"]),
    align: z.enum(["LEFT", "CENTER", "RIGHT", "JUSTIFIED"]),
    verticalAlign: z.enum(["TOP", "CENTER", "BOTTOM"]).optional(),
    maxLines: z.number().int().min(1).optional(),
    lineCount: z.number().int().min(1).optional(),
    runs: z.array(textRunSchema),
  })
  .superRefine((textNode, context) => {
    const problem = findRunCoverageProblem(textNode.characters.length, textNode.runs);
    if (problem === null) return;

    const path = problem.runIndex === undefined ? ["runs"] : ["runs", problem.runIndex];
    context.addIssue({ code: "custom", path, message: problem.message });
  });

export const svgNodeSchema = z.object({
  ...baseNodeFields,
  type: z.literal("SVG"),
  markup: z.string().min(1),
});

export const rectNodeSchema = z.object({
  ...baseNodeFields,
  type: z.literal("RECT"),
  fills: z.array(paintSchema),
  strokes: strokeSchema.optional(),
  radius: fourLengthsSchema.optional(),
});

const frameWithoutChildrenSchema = z.object({
  ...baseNodeFields,
  type: z.literal("FRAME"),
  fills: z.array(paintSchema),
  strokes: strokeSchema.optional(),
  radius: fourLengthsSchema.optional(),
  clipsContent: z.boolean().optional(),
  layout: autoLayoutSchema.optional(),
});

export type TextNode = z.infer<typeof textNodeSchema>;
export type SvgNode = z.infer<typeof svgNodeSchema>;
export type RectNode = z.infer<typeof rectNodeSchema>;
export type FrameNode = z.infer<typeof frameWithoutChildrenSchema> & { children: Node[] };
export type Node = FrameNode | TextNode | SvgNode | RectNode;

export const nodeSchema: z.ZodType<Node> = z.lazy(() =>
  z.discriminatedUnion("type", [frameNodeSchema, textNodeSchema, svgNodeSchema, rectNodeSchema]),
);

export const frameNodeSchema = frameWithoutChildrenSchema.extend({
  children: z.array(nodeSchema),
});

const viewportSchema = z.object({
  width: z.number().positive(),
  height: z.number().positive(),
  dpr: z.literal(1),
});

export const rootFrameSchema = frameNodeSchema.extend({
  viewport: viewportSchema,
});

export type RootFrame = z.infer<typeof rootFrameSchema>;
