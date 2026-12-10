import type { z } from "zod";
import type {
  assetIdSchema,
  blendModeSchema,
  effectSchema,
  imagePaintSchema,
  linearGradientPaintSchema,
  paintSchema,
  solidPaintSchema,
  strokeSchema,
} from "../schemas/paint.ts";

export type AssetId = z.infer<typeof assetIdSchema>;
export type SolidPaint = z.infer<typeof solidPaintSchema>;
export type LinearGradientPaint = z.infer<typeof linearGradientPaintSchema>;
export type ImagePaint = z.infer<typeof imagePaintSchema>;
export type Paint = z.infer<typeof paintSchema>;
export type Stroke = z.infer<typeof strokeSchema>;
export type Effect = z.infer<typeof effectSchema>;
export type BlendMode = z.infer<typeof blendModeSchema>;
