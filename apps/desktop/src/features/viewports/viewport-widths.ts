import { z } from "zod";
import type { WidthAddition } from "@/types";

export const MIN_VIEWPORT_WIDTH = 320;
export const MAX_VIEWPORT_WIDTH = 3840;
export const MAX_VIEWPORT_COUNT = 4;
export const DEFAULT_VIEWPORT_WIDTHS = [1440, 390];

export const viewportWidthSchema = z
  .number({ error: "Enter a width in pixels." })
  .int("Use a whole number of pixels.")
  .min(MIN_VIEWPORT_WIDTH, `Use at least ${MIN_VIEWPORT_WIDTH} px.`)
  .max(MAX_VIEWPORT_WIDTH, `Use at most ${MAX_VIEWPORT_WIDTH} px.`);

export const viewportWidthsSchema = z
  .array(viewportWidthSchema)
  .min(1)
  .max(MAX_VIEWPORT_COUNT)
  .refine(hasNoRepeats);

export function canAddViewportWidth(widths: number[]): boolean {
  return widths.length < MAX_VIEWPORT_COUNT;
}

export function canRemoveViewportWidth(widths: number[]): boolean {
  return widths.length > 1;
}

export function addViewportWidth(widths: number[], typedWidth: string): WidthAddition {
  if (!canAddViewportWidth(widths)) {
    return { ok: false, message: `Remove a width first; ${MAX_VIEWPORT_COUNT} is the most.` };
  }

  const parsed = viewportWidthSchema.safeParse(typedWidth.trim() === "" ? NaN : Number(typedWidth));
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Enter a width in pixels." };
  }
  if (widths.includes(parsed.data)) {
    return { ok: false, message: `${parsed.data} px is already in the list.` };
  }
  return { ok: true, widths: [...widths, parsed.data] };
}

export function removeViewportWidth(widths: number[], removedWidth: number): number[] {
  if (!canRemoveViewportWidth(widths)) {
    return widths;
  }
  return widths.filter((width) => width !== removedWidth);
}

function hasNoRepeats(widths: number[]): boolean {
  return new Set(widths).size === widths.length;
}
