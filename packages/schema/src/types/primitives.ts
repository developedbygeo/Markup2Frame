import type { z } from "zod";
import type { rgbaSchema } from "../schemas/primitives.ts";

export type RGBA = z.infer<typeof rgbaSchema>;
