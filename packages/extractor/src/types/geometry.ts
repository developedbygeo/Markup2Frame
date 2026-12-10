import type { BoxSize } from "./styles.ts";

export interface Point {
  x: number;
  y: number;
}

export interface PageBox extends Point, BoxSize {}

export interface EdgeInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}
