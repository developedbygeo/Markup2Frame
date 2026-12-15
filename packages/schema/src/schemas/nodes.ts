import { z } from "zod";
import { autoLayoutSchema, gridCellSchema, sizingSchema } from "./layout.ts";
import { blendModeSchema, effectSchema, paintSchema, strokeSchema } from "./paint.ts";
import { fourLengthsSchema, lengthSchema, ratioSchema } from "./primitives.ts";
import { findRunCoverageProblem } from "../run-coverage.ts";
import type { Node } from "../types/nodes.ts";
import { textRunSchema } from "./text.ts";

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
    truncation: z.enum(["ENDING"]).optional(),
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

export const frameWithoutChildrenSchema = z.object({
  ...baseNodeFields,
  type: z.literal("FRAME"),
  fills: z.array(paintSchema),
  strokes: strokeSchema.optional(),
  radius: fourLengthsSchema.optional(),
  clipsContent: z.boolean().optional(),
  layout: autoLayoutSchema.optional(),
});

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
