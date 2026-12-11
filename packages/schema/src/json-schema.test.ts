import { describe, expect, it } from "vitest";
import { designTreeJsonSchema } from "./json-schema.ts";

describe("designTreeJsonSchema", () => {
  it("describes the Design Tree as a JSON Schema 2020-12 object", () => {
    expect(designTreeJsonSchema()).toMatchObject({
      $schema: "https://json-schema.org/draft/2020-12/schema",
      type: "object",
      required: ["version", "source", "roots", "assets", "fonts", "warnings"],
    });
  });

  it("accepts fields added by later versions", () => {
    const serializedSchema = JSON.stringify(designTreeJsonSchema());

    expect(serializedSchema).not.toContain('"additionalProperties":false');
  });

  it("describes nested nodes by reference, because frames contain nodes", () => {
    const serializedSchema = JSON.stringify(designTreeJsonSchema());

    expect(serializedSchema).toContain('"$ref":"#/$defs/');
  });

  it("requires asset ids to be sha256 digests", () => {
    expect(designTreeJsonSchema()).toMatchObject({
      properties: { assets: { propertyNames: { pattern: "^sha256:[0-9a-f]{64}$" } } },
    });
  });
});
