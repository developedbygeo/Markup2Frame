import { describe, expect, it } from "vitest";
import type { ControlState } from "../types/index.ts";
import { describeControlText } from "./control-text.ts";

function control(overrides: Partial<ControlState> = {}): ControlState {
  return {
    tag: "INPUT",
    type: "text",
    value: "",
    placeholder: "",
    selectedLabel: null,
    ...overrides,
  };
}

describe("describeControlText", () => {
  it("shows what was typed into a field", () => {
    expect(describeControlText(control({ value: "Ada", placeholder: "Name" }))).toEqual({
      kind: "TEXT",
      characters: "Ada",
      isPlaceholder: false,
      isMultiLine: false,
    });
  });

  it("shows the placeholder of an empty field", () => {
    expect(describeControlText(control({ placeholder: "Name" }))).toMatchObject({
      characters: "Name",
      isPlaceholder: true,
    });
  });

  it("has no text for an empty field without a placeholder", () => {
    expect(describeControlText(control())).toEqual({ kind: "EMPTY" });
  });

  it("hides a password behind dots", () => {
    const password = control({ type: "password", value: "secret" });

    expect(describeControlText(password)).toMatchObject({ characters: "••••••" });
  });

  it("lets the text of a textarea run over several lines", () => {
    const textarea = control({ tag: "TEXTAREA", type: "textarea", value: "One\nTwo" });

    expect(describeControlText(textarea)).toMatchObject({
      characters: "One\nTwo",
      isMultiLine: true,
    });
  });

  it("shows the chosen option of a select", () => {
    const select = control({ tag: "SELECT", type: "select-one", selectedLabel: "Monthly" });

    expect(describeControlText(select)).toMatchObject({ characters: "Monthly" });
  });

  it("shows the label of a button input, or the browser's own for submit and reset", () => {
    expect(describeControlText(control({ type: "submit", value: "Send" }))).toMatchObject({
      characters: "Send",
    });
    expect(describeControlText(control({ type: "submit" }))).toMatchObject({
      characters: "Submit",
    });
    expect(describeControlText(control({ type: "reset" }))).toMatchObject({ characters: "Reset" });
    expect(describeControlText(control({ type: "button" }))).toEqual({ kind: "EMPTY" });
  });

  it("has no text for a hidden input", () => {
    expect(describeControlText(control({ type: "hidden", value: "token" }))).toEqual({
      kind: "EMPTY",
    });
  });

  it.each(["checkbox", "radio", "range", "color", "file", "date"])(
    "reports an input of type %s as drawn by the browser",
    (type) => {
      expect(describeControlText(control({ type }))).toEqual({
        kind: "UNSUPPORTED",
        feature: `input type="${type}"`,
      });
    },
  );
});
