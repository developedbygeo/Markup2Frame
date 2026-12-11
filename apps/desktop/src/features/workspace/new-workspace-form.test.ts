import { describe, expect, it } from "vitest";
import { newWorkspaceSchema, pastedHtmlOrStarter } from "./new-workspace-form";

function nameErrorOf(name: string): string | undefined {
  const result = newWorkspaceSchema.safeParse({ name, html: "" });
  return result.success ? undefined : result.error.issues[0]?.message;
}

describe("newWorkspaceSchema", () => {
  it("accepts a plain name and trims it", () => {
    const result = newWorkspaceSchema.safeParse({ name: "  Landing page v2 ", html: "" });

    expect(result.data?.name).toBe("Landing page v2");
  });

  it("asks for a name when it is blank", () => {
    expect(nameErrorOf("   ")).toBe("Give the workspace a name.");
  });

  it.each(["a/b", "a\\b", "C:evil", "what?", "a*b"])(
    "rejects %j because of its characters",
    (name) => {
      expect(nameErrorOf(name)).toMatch(/^A name cannot contain/);
    },
  );

  it.each([".hidden", "name."])("rejects %j because of the dot", (name) => {
    expect(nameErrorOf(name)).toBe("A name cannot start or end with a dot.");
  });

  it("rejects a name that is too long", () => {
    expect(nameErrorOf("a".repeat(101))).toBe("Use at most 100 characters.");
  });
});

describe("pastedHtmlOrStarter", () => {
  it("passes pasted HTML on", () => {
    expect(pastedHtmlOrStarter("<p>Hello</p>")).toBe("<p>Hello</p>");
  });

  it("asks for the starter page when nothing was pasted", () => {
    expect(pastedHtmlOrStarter("  \n ")).toBeUndefined();
  });
});
