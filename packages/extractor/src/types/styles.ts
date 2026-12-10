import type { AssetId } from "@markup2frame/schema/types";

export interface StyleMapping<Value> {
  value: Value;
  unsupported: string[];
}

export interface BoxSize {
  width: number;
  height: number;
}

export interface CornerRadii {
  topLeft: string;
  topRight: string;
  bottomRight: string;
  bottomLeft: string;
}

export type RadiusPerCorner = [number, number, number, number];

export interface BorderSide {
  width: string;
  style: string;
  color: string;
}

export interface BorderSides {
  top: BorderSide;
  right: BorderSide;
  bottom: BorderSide;
  left: BorderSide;
}

export interface BackgroundStyle {
  color: string;
  image: string;
  size: string;
  repeat: string;
}

export type RegisterImage = (url: string) => AssetId;
