import type { DesignTree } from "./tree.ts";

export type ParseResult = { ok: true; tree: DesignTree } | { ok: false; errors: string[] };
