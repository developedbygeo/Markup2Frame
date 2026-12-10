import { z } from "zod";
import { paintSchema } from "./paint.ts";

const fontWeightSchema = z.number().min(1).max(1000);

const fontSchema = z.object({
  family: z.string().min(1),
  style: z.string().min(1),
  weight: fontWeightSchema,
  fallbacks: z.array(z.string()),
});

const lineHeightSchema = z.discriminatedUnion("unit", [
  z.object({ unit: z.literal("AUTO") }),
  z.object({ unit: z.enum(["PIXELS", "PERCENT"]), value: z.number() }),
]);

const letterSpacingSchema = z.object({
  unit: z.enum(["PIXELS", "PERCENT"]),
  value: z.number(),
});

export const textRunSchema = z.object({
  start: z.number().int().min(0),
  end: z.number().int().min(0),
  font: fontSchema,
  size: z.number().positive(),
  lineHeight: lineHeightSchema,
  letterSpacing: letterSpacingSchema,
  fills: z.array(paintSchema),
  decoration: z.enum(["UNDERLINE", "STRIKETHROUGH"]).optional(),
  textCase: z.enum(["UPPER", "LOWER", "TITLE"]).optional(),
  link: z.string().optional(),
});

export const fontRefSchema = z.object({
  family: z.string().min(1),
  style: z.string().min(1),
  weight: fontWeightSchema,
  usedBy: z.number().int().min(0),
});
