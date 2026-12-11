export type AppErrorKind =
  "workspace" | "render" | "asset" | "extract" | "bridge" | "pty" | "unknown";

export interface AppErrorPayload {
  kind: AppErrorKind;
  code: string;
  message: string;
}
