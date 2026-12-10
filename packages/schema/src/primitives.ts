import { z } from "zod";

export const ratioSchema = z.number().min(0).max(1);

export const lengthSchema = z.number().min(0);

export const fourNumbersSchema = z.tuple([z.number(), z.number(), z.number(), z.number()]);

export const fourLengthsSchema = z.tuple([lengthSchema, lengthSchema, lengthSchema, lengthSchema]);

export const rgbaSchema = z.object({
  r: ratioSchema,
  g: ratioSchema,
  b: ratioSchema,
  a: ratioSchema,
});

export type RGBA = z.infer<typeof rgbaSchema>;
