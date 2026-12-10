import type { CharacterLayout, CharacterSpan, TextPiece } from "../types/index.ts";

const COLLAPSIBLE_WHITESPACE = /[ \t\n\r\f]+/g;

export function layOutCharacters(
  pieces: TextPiece[],
  preservesWhitespace: boolean,
): CharacterLayout {
  const layout: CharacterLayout = { characters: "", spans: [] };

  for (const piece of pieces) {
    if (piece.isLineBreak && !preservesWhitespace) {
      removeTrailingSpace(layout);
    }
    const start = layout.characters.length;
    layout.characters += textToAppend(piece, layout.characters, preservesWhitespace);
    layout.spans.push({ start, end: layout.characters.length });
  }

  if (!preservesWhitespace) {
    removeTrailingSpace(layout);
  }
  return layout;
}

function textToAppend(piece: TextPiece, precedingText: string, preservesWhitespace: boolean) {
  if (piece.isLineBreak) {
    return "\n";
  }
  if (preservesWhitespace) {
    return piece.text;
  }

  const collapsed = piece.text.replace(COLLAPSIBLE_WHITESPACE, " ");
  const startsNewLine = precedingText === "" || precedingText.endsWith("\n");
  const followsSpace = precedingText.endsWith(" ");
  if ((startsNewLine || followsSpace) && collapsed.startsWith(" ")) {
    return collapsed.slice(1);
  }
  return collapsed;
}

function removeTrailingSpace(layout: CharacterLayout): void {
  if (!layout.characters.endsWith(" ")) {
    return;
  }
  layout.characters = layout.characters.slice(0, -1);
  layout.spans = layout.spans.map((span) => clampSpan(span, layout.characters.length));
}

function clampSpan(span: CharacterSpan, characterCount: number): CharacterSpan {
  return {
    start: Math.min(span.start, characterCount),
    end: Math.min(span.end, characterCount),
  };
}
