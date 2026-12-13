import type { DesignTree } from "@markup2frame/schema/types";
import type { BuildProgress, BuildWarning } from "./build.ts";

export interface Connection {
  port: number;
  token: string;
  autoPull: boolean;
}

export interface ImageBytes {
  assetId: string;
  bytes: Uint8Array;
}

export interface PreparedDesign {
  tree: DesignTree;
  images: ImageBytes[];
  etag: string | null;
}

export type UiMessage =
  | { type: "loadConnection" }
  | { type: "saveConnection"; connection: Connection }
  | ({ type: "build" } & PreparedDesign);

export type MainMessage =
  | { type: "connection"; connection: Connection | null }
  | ({ type: "progress" } & BuildProgress)
  | { type: "built"; etag: string | null; nodeCount: number; warnings: BuildWarning[] }
  | { type: "failed"; etag: string | null; message: string };
