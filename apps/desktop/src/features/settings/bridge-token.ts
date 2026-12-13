const VISIBLE_CHARACTERS = 4;
const MASK_CHARACTER = "•";

export function maskToken(token: string): string {
  if (token.length <= VISIBLE_CHARACTERS) {
    return MASK_CHARACTER.repeat(token.length);
  }
  const hiddenLength = token.length - VISIBLE_CHARACTERS;
  return MASK_CHARACTER.repeat(hiddenLength) + token.slice(-VISIBLE_CHARACTERS);
}

export function describePort(port: number | null | undefined): string {
  if (port === undefined) {
    return "Checking…";
  }
  return port === null ? "Not available: ports 48123–48126 are in use" : String(port);
}
