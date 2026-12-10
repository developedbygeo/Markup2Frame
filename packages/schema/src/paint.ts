import { z } from "zod";
import { fourLengthsSchema, lengthSchema, ratioSchema, rgbaSchema } from "./primitives.ts";

export const assetIdSchema = z
  .string()
  .regex(/^sha256:[0-9a-f]{64}$/, "expected sha256:<64 hex characters>");

const solidPaintSchema = z.object({
  type: z.literal("SOLID"),
  color: rgbaSchema,
});

const gradientStopSchema = z.object({
  pos: ratioSchema,
  color: rgbaSchema,
});

const affineRowSchema = z.tuple([z.number(), z.number(), z.number()]);

const linearGradientPaintSchema = z.object({
  type: z.literal("GRADIENT_LINEAR"),
  stops: z.array(gradientStopSchema).min(2),
  transform: z.tuple([affineRowSchema, affineRowSchema]),
});

const imagePaintSchema = z.object({
  type: z.literal("IMAGE"),
  assetId: assetIdSchema,
  scaleMode: z.enum(["FILL", "FIT", "TILE", "CROP"]),
  opacity: ratioSchema.optional(),
});

export const paintSchema = z.discriminatedUnion("type", [
  solidPaintSchema,
  linearGradientPaintSchema,
  imagePaintSchema,
]);

export const strokeSchema = z.object({
  paints: z.array(paintSchema),
  weights: fourLengthsSchema,
  align: z.enum(["INSIDE", "CENTER", "OUTSIDE"]),
  dash: z.array(lengthSchema).optional(),
});

export const effectSchema = z.object({
  type: z.enum(["DROP_SHADOW", "INNER_SHADOW"]),
  color: rgbaSchema,
  x: z.number(),
  y: z.number(),
  blur: lengthSchema,
  spread: z.number(),
});

export const blendModeSchema = z.enum([
  "NORMAL",
  "MULTIPLY",
  "SCREEN",
  "OVERLAY",
  "DARKEN",
  "LIGHTEN",
  "COLOR_DODGE",
  "COLOR_BURN",
  "HARD_LIGHT",
  "SOFT_LIGHT",
  "DIFFERENCE",
  "EXCLUSION",
  "HUE",
  "SATURATION",
  "COLOR",
  "LUMINOSITY",
]);

export type AssetId = z.infer<typeof assetIdSchema>;
export type Paint = z.infer<typeof paintSchema>;
export type Stroke = z.infer<typeof strokeSchema>;
export type Effect = z.infer<typeof effectSchema>;
export type BlendMode = z.infer<typeof blendModeSchema>;
