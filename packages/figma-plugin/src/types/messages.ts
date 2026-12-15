import type { DesignTree } from "@markup2frame/schema/types";
import type { BuildPreferences, BuildProgress, BuildWarning, FailedLayer } from "./build.ts";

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

export interface BuildRequest extends PreparedDesign {
  preferences: BuildPreferences;
}

export type UiMessage =
  | { type: "loadConnection" }
  | { type: "saveConnection"; connection: Connection }
  | { type: "loadPreferences" }
  | { type: "savePreferences"; preferences: BuildPreferences }
  | ({ type: "build" } & BuildRequest);

export type MainMessage =
  | { type: "connection"; connection: Connection | null }
  | { type: "preferences"; preferences: Partial<BuildPreferences> }
  | ({ type: "progress" } & BuildProgress)
  | {
      type: "built";
      etag: string | null;
      nodeCount: number;
      componentCount: number;
      variableCount: number;
      warnings: BuildWarning[];
    }
  | {
      type: "failed";
      etag: string | null;
      message: string;
      failedLayer: FailedLayer | null;
      keptPartialImport: boolean;
    };
