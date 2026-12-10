import type { z } from "zod";
import type { assetSchema, designTreeSchema, warningSchema } from "../schemas/tree.ts";

export type Asset = z.infer<typeof assetSchema>;
export type Warning = z.infer<typeof warningSchema>;
export type DesignTree = z.infer<typeof designTreeSchema>;
