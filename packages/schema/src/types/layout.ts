import type { z } from "zod";
import type {
  autoLayoutSchema,
  gridCellSchema,
  gridTrackSchema,
  sizingSchema,
} from "../schemas/layout.ts";

export type Sizing = z.infer<typeof sizingSchema>;
export type GridCell = z.infer<typeof gridCellSchema>;
export type GridTrack = z.infer<typeof gridTrackSchema>;
export type AutoLayout = z.infer<typeof autoLayoutSchema>;
