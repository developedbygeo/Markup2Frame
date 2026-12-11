import { z } from "zod";
import { designTreeSchema } from "./schemas/tree.ts";

export function designTreeJsonSchema(): Record<string, unknown> {
  return z.toJSONSchema(designTreeSchema, { io: "input" });
}
