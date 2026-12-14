import type { TextRun } from "@markup2frame/schema/types";
import type { PageBox } from "./geometry.ts";

export type RunStyle = Omit<TextRun, "start" | "end">;

export interface TextPiece {
  text: string;
  isLineBreak: boolean;
}

export interface CharacterSpan {
  start: number;
  end: number;
}

export interface CharacterLayout {
  characters: string;
  spans: CharacterSpan[];
}

export interface InheritedTextState {
  isUnderlined: boolean;
  isStruckThrough: boolean;
  link: string | undefined;
}

export interface TextSegment extends TextPiece, InheritedTextState {
  styleSource: Element;
}

export interface TextBoxInput {
  lineRects: PageBox[];
  lineHeightInPixels: number | null;
  containerContentBox: PageBox;
}

export interface TextBox {
  box: PageBox;
  lineCount: number;
}

export interface UsedFamily {
  family: string;
  fallbacks: string[];
}

export type FontAvailabilityCheck = (family: string) => boolean;
