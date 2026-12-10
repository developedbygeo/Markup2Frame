import type { NamingInput } from "../types/index.ts";

const MAX_TEXT_NAME_LENGTH = 40;

export function nameForElement(input: NamingInput): string {
  const ariaLabel = input.ariaLabel?.trim() ?? "";
  if (ariaLabel !== "") {
    return ariaLabel;
  }
  if (input.id !== "") {
    return `#${input.id}`;
  }

  const [firstClass] = input.classes;
  return firstClass === undefined ? input.tag : `${input.tag}.${firstClass}`;
}

export function nameForText(characters: string): string {
  const singleLine = characters.replace(/\s+/g, " ").trim();
  if (singleLine.length <= MAX_TEXT_NAME_LENGTH) {
    return singleLine;
  }
  return `${singleLine.slice(0, MAX_TEXT_NAME_LENGTH - 1).trimEnd()}…`;
}
