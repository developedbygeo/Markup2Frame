import { z } from "zod";
import { rootFrameSchema } from "./nodes.ts";
import { assetIdSchema } from "./paint.ts";
import { rgbaSchema } from "./primitives.ts";
import { VERSION_PATTERN } from "../version.ts";
import { fontRefSchema } from "./text.ts";

export const assetSchema = z.object({
  mime: z.enum(["image/png", "image/jpeg", "image/gif"]),
  width: z.number().positive(),
  height: z.number().positive(),
  data: z.string().optional(),
  url: z.string().optional(),
});

export const warningSchema = z.object({
  code: z.string(),
  message: z.string(),
  nodeId: z.string().optional(),
});

const variableNameSchema = z.string().min(1);

export const variableSchema = z.discriminatedUnion("type", [
  z.object({ name: variableNameSchema, type: z.literal("COLOR"), value: rgbaSchema }),
  z.object({ name: variableNameSchema, type: z.literal("NUMBER"), value: z.number() }),
]);

const sourceSchema = z.object({
  kind: z.enum(["html", "file", "url"]),
  name: z.string().optional(),
  url: z.string().optional(),
  workspace: z.string().optional(),
  capturedAt: z.string(),
});

export const designTreeSchema = z.object({
  version: z.string().regex(VERSION_PATTERN, "expected a version like 0.1.0"),
  source: sourceSchema,
  roots: z.array(rootFrameSchema).min(1),
  assets: z.record(assetIdSchema, assetSchema),
  fonts: z.array(fontRefSchema),
  warnings: z.array(warningSchema),
  variables: z.array(variableSchema).optional(),
});
