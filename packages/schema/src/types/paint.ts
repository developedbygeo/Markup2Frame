import type { z } from "zod";
import type {
  assetIdSchema,
  blendModeSchema,
  blurEffectSchema,
  effectSchema,
  gradientPaintSchema,
  imagePaintSchema,
  paintSchema,
  shadowEffectSchema,
  solidPaintSchema,
  strokeSchema,
} from "../schemas/paint.ts";

export type AssetId = z.infer<typeof assetIdSchema>;
export type SolidPaint = z.infer<typeof solidPaintSchema>;
export type GradientPaint = z.infer<typeof gradientPaintSchema>;
export type ImagePaint = z.infer<typeof imagePaintSchema>;
export type Paint = z.infer<typeof paintSchema>;
export type Stroke = z.infer<typeof strokeSchema>;
export type ShadowEffect = z.infer<typeof shadowEffectSchema>;
export type BlurEffect = z.infer<typeof blurEffectSchema>;
export type Effect = z.infer<typeof effectSchema>;
export type BlendMode = z.infer<typeof blendModeSchema>;
