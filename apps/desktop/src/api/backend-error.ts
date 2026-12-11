import { z } from "zod";
import type { AppErrorKind, AppErrorPayload } from "@/types";

const KNOWN_KINDS: AppErrorKind[] = ["workspace", "render", "asset", "extract", "bridge", "pty"];
const UNKNOWN_CODE = "unknown";

const errorPayloadSchema = z.object({
  kind: z.string(),
  code: z.string(),
  message: z.string(),
});

export class BackendError extends Error implements AppErrorPayload {
  readonly kind: AppErrorKind;
  readonly code: string;

  constructor(payload: AppErrorPayload) {
    super(payload.message);
    this.name = "BackendError";
    this.kind = payload.kind;
    this.code = payload.code;
  }
}

export function toBackendError(thrown: unknown): BackendError {
  if (thrown instanceof BackendError) {
    return thrown;
  }

  const parsed = errorPayloadSchema.safeParse(thrown);
  if (parsed.success) {
    return new BackendError({ ...parsed.data, kind: toKnownKind(parsed.data.kind) });
  }
  return new BackendError({ kind: "unknown", code: UNKNOWN_CODE, message: describe(thrown) });
}

export function errorMessageOf(thrown: unknown): string {
  return toBackendError(thrown).message;
}

function toKnownKind(kind: string): AppErrorKind {
  return KNOWN_KINDS.find((known) => known === kind) ?? "unknown";
}

function describe(thrown: unknown): string {
  if (thrown instanceof Error) {
    return thrown.message;
  }
  if (typeof thrown === "string" && thrown !== "") {
    return thrown;
  }
  return "Something went wrong. Try again, and restart the app if it keeps happening.";
}
