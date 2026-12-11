import { describe, expect, it } from "vitest";
import { BackendError, errorMessageOf, toBackendError } from "./backend-error";

describe("toBackendError", () => {
  it("keeps the kind, code and message the backend sent", () => {
    const payload = {
      kind: "workspace",
      code: "outsideRoot",
      message: "It is outside the workspace.",
      path: "../secret.txt",
    };

    const error = toBackendError(payload);

    expect(error).toBeInstanceOf(BackendError);
    expect(error).toMatchObject({
      kind: "workspace",
      code: "outsideRoot",
      message: "It is outside the workspace.",
    });
  });

  it("marks a kind it does not know as unknown", () => {
    const payload = { kind: "telepathy", code: "lost", message: "No signal." };

    expect(toBackendError(payload)).toMatchObject({ kind: "unknown", message: "No signal." });
  });

  it("returns an error it already converted unchanged", () => {
    const error = new BackendError({ kind: "pty", code: "spawnFailed", message: "No shell." });

    expect(toBackendError(error)).toBe(error);
  });

  it("uses the message of an ordinary error", () => {
    expect(toBackendError(new Error("boom"))).toMatchObject({ kind: "unknown", message: "boom" });
  });

  it("uses a thrown string as the message", () => {
    expect(toBackendError("window not found").message).toBe("window not found");
  });

  it.each([undefined, null, 42, {}, ""])("falls back to a general message for %j", (thrown) => {
    expect(toBackendError(thrown).message).toMatch(/^Something went wrong\./);
  });
});

describe("errorMessageOf", () => {
  it("returns the message to show", () => {
    const payload = { kind: "bridge", code: "nothingToSend", message: "Convert the page first." };

    expect(errorMessageOf(payload)).toBe("Convert the page first.");
  });
});
