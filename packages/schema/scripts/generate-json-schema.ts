import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { designTreeJsonSchema } from "../src/json-schema.ts";

const outputFile = path.resolve(import.meta.dirname, "../dist/design-tree.schema.json");

mkdirSync(path.dirname(outputFile), { recursive: true });
writeFileSync(outputFile, `${JSON.stringify(designTreeJsonSchema(), null, 2)}\n`);
console.log(`Wrote ${outputFile}`);
