import { z } from "zod";
import { rootFrameSchema } from "./nodes.ts";
import { assetIdSchema } from "./paint.ts";
import { fontRefSchema } from "./text.ts";

export const SCHEMA_VERSION = "0.1.0";

export const VERSION_PATTERN = /^\d+\.\d+\.\d+$/;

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

const sourceSchema = z.object({
  kind: z.enum(["html", "file", "url"]),
  name: z.string().optional(),
  url: z.string().optional(),
  capturedAt: z.string(),
});

export const designTreeSchema = z.object({
  version: z.string().regex(VERSION_PATTERN, "expected a version like 0.1.0"),
  source: sourceSchema,
  roots: z.array(rootFrameSchema).min(1),
  assets: z.record(assetIdSchema, assetSchema),
  fonts: z.array(fontRefSchema),
  warnings: z.array(warningSchema),
});

export type Asset = z.infer<typeof assetSchema>;
export type Warning = z.infer<typeof warningSchema>;
export type DesignTree = z.infer<typeof designTreeSchema>;
