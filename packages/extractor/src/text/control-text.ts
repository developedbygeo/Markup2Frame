import type { ControlState, ControlText } from "../types/index.ts";

const TYPED_INPUT_TYPES = new Set(["text", "search", "email", "url", "tel", "number", "password"]);
const DEFAULT_LABEL_BY_BUTTON_TYPE: Partial<Record<string, string>> = {
  button: "",
  submit: "Submit",
  reset: "Reset",
};
const PASSWORD_DOT = "•";

export function describeControlText(control: ControlState): ControlText {
  if (control.tag === "TEXTAREA") {
    return typedText(control.value, control.placeholder, true);
  }
  if (control.tag === "SELECT") {
    return shownText(control.selectedLabel ?? "", false);
  }

  const defaultLabel = DEFAULT_LABEL_BY_BUTTON_TYPE[control.type];
  if (defaultLabel !== undefined) {
    return shownText(control.value === "" ? defaultLabel : control.value, false);
  }
  if (control.type === "hidden") {
    return { kind: "EMPTY" };
  }
  if (!TYPED_INPUT_TYPES.has(control.type)) {
    return { kind: "UNSUPPORTED", feature: `input type="${control.type}"` };
  }

  const value =
    control.type === "password" ? PASSWORD_DOT.repeat(control.value.length) : control.value;
  return typedText(value, control.placeholder, false);
}

function typedText(value: string, placeholder: string, isMultiLine: boolean): ControlText {
  if (value !== "") {
    return { kind: "TEXT", characters: value, isPlaceholder: false, isMultiLine };
  }
  if (placeholder !== "") {
    return { kind: "TEXT", characters: placeholder, isPlaceholder: true, isMultiLine };
  }
  return { kind: "EMPTY" };
}

function shownText(characters: string, isMultiLine: boolean): ControlText {
  return characters === ""
    ? { kind: "EMPTY" }
    : { kind: "TEXT", characters, isPlaceholder: false, isMultiLine };
}
