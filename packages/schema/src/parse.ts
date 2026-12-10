import type { z } from "zod";
import type { DesignTree } from "./tree.ts";
import { designTreeSchema, SCHEMA_VERSION, VERSION_PATTERN } from "./tree.ts";

export type ParseResult = { ok: true; tree: DesignTree } | { ok: false; errors: string[] };

const MAX_REPORTED_ERRORS = 20;

export function parseTree(input: unknown): ParseResult {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ["A Design Tree must be a JSON object."] };
  }

  const versionError = describeUnsupportedVersion(input.version);
  if (versionError !== null) {
    return { ok: false, errors: [versionError] };
  }

  const result = designTreeSchema.safeParse(input);
  if (!result.success) {
    return { ok: false, errors: describeIssues(result.error.issues) };
  }
  return { ok: true, tree: result.data };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function majorOf(version: string): string {
  return version.slice(0, version.indexOf("."));
}

function describeUnsupportedVersion(version: unknown): string | null {
  if (typeof version !== "string" || !VERSION_PATTERN.test(version)) {
    return null;
  }

  const supportedMajor = majorOf(SCHEMA_VERSION);
  if (majorOf(version) === supportedMajor) {
    return null;
  }
  return `This Design Tree is version ${version}, but this build reads version ${supportedMajor}.x. Update the app and the plugin to the same release.`;
}

function describeIssues(issues: readonly z.core.$ZodIssue[]): string[] {
  const descriptions = issues.slice(0, MAX_REPORTED_ERRORS).map(describeIssue);

  const unreportedCount = issues.length - descriptions.length;
  if (unreportedCount > 0) {
    descriptions.push(`…and ${unreportedCount} more.`);
  }
  return descriptions;
}

function describeIssue(issue: z.core.$ZodIssue): string {
  const location = formatPath(issue.path);
  return location === "" ? issue.message : `${location}: ${issue.message}`;
}

function formatPath(path: readonly PropertyKey[]): string {
  let formatted = "";
  for (const segment of path) {
    if (typeof segment === "number") {
      formatted += `[${segment}]`;
    } else if (formatted === "") {
      formatted = String(segment);
    } else {
      formatted += `.${String(segment)}`;
    }
  }
  return formatted;
}
