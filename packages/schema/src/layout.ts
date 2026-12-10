import { z } from "zod";
import { fourNumbersSchema, lengthSchema } from "./primitives.ts";

const axisSizingSchema = z.enum(["FIXED", "HUG", "FILL"]);

export const sizingSchema = z.object({
  h: axisSizingSchema,
  v: axisSizingSchema,
});

const gridTrackIndexSchema = z.number().int().min(0);
const gridTrackSpanSchema = z.number().int().min(1);

export const gridCellSchema = z.object({
  row: gridTrackIndexSchema,
  column: gridTrackIndexSchema,
  rowSpan: gridTrackSpanSchema.optional(),
  columnSpan: gridTrackSpanSchema.optional(),
});

export const gridTrackSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("FIXED"), value: lengthSchema }),
  z.object({ type: z.literal("FLEX"), value: lengthSchema }),
  z.object({ type: z.literal("HUG") }),
]);

const gridTracksSchema = z.object({
  columns: z.array(gridTrackSchema).min(1),
  rows: z.array(gridTrackSchema).min(1),
});

export const autoLayoutSchema = z.object({
  mode: z.enum(["HORIZONTAL", "VERTICAL", "GRID"]),
  wrap: z.boolean().optional(),
  gap: z.number(),
  counterGap: z.number().optional(),
  padding: fourNumbersSchema,
  primaryAlign: z.enum(["MIN", "CENTER", "MAX", "SPACE_BETWEEN"]),
  counterAlign: z.enum(["MIN", "CENTER", "MAX", "BASELINE"]),
  grid: gridTracksSchema.optional(),
});

export type Sizing = z.infer<typeof sizingSchema>;
export type GridCell = z.infer<typeof gridCellSchema>;
export type GridTrack = z.infer<typeof gridTrackSchema>;
export type AutoLayout = z.infer<typeof autoLayoutSchema>;
