import { buildTree } from "./build/build-tree.ts";
import { loadConnection, saveConnection } from "./figma/connection-storage.ts";
import { createFigmaAdapter } from "./figma/figma-adapter.ts";
import { loadPreferences, savePreferences } from "./figma/preferences-storage.ts";
import {
  presentComponents,
  presentRoots,
  removeUnfinishedLayers,
  summarise,
} from "./figma/present-result.ts";
import type { BuildRequest, MainMessage, UiMessage } from "./types/index.ts";

const UI_SIZE = { width: 360, height: 520 };

figma.showUI(__html__, { ...UI_SIZE, themeColors: true });

figma.ui.onmessage = (message: UiMessage) => {
  void handleMessage(message);
};

function send(message: MainMessage): void {
  figma.ui.postMessage(message);
}

async function handleMessage(message: UiMessage): Promise<void> {
  switch (message.type) {
    case "loadConnection":
      send({ type: "connection", connection: await loadConnection() });
      return;
    case "saveConnection":
      await saveConnection(message.connection);
      return;
    case "loadPreferences":
      send({ type: "preferences", preferences: await loadPreferences() });
      return;
    case "savePreferences":
      await savePreferences(message.preferences);
      return;
    case "build":
      await buildDesign(message);
  }
}

async function buildDesign(design: BuildRequest): Promise<void> {
  const adapter = createFigmaAdapter();
  const imageBytesByAssetId = new Map(design.images.map((image) => [image.assetId, image.bytes]));

  try {
    const result = await buildTree(design.tree, adapter, {
      preferences: design.preferences,
      imageBytesByAssetId,
      onProgress: (progress) => {
        send({ type: "progress", ...progress });
      },
    });

    presentRoots(result.roots);
    presentComponents(result.components, result.roots);
    figma.notify(summarise(result.nodeCount, result.warnings.length));
    send({
      type: "built",
      etag: design.etag,
      nodeCount: result.nodeCount,
      componentCount: result.components.length,
      variableCount: result.variableCount,
      warnings: result.warnings,
    });
  } catch (thrown) {
    removeUnfinishedLayers(adapter.createdNodes);
    const message = thrown instanceof Error ? thrown.message : String(thrown);
    figma.notify(`The design could not be built: ${message}`, { error: true });
    send({ type: "failed", etag: design.etag, message });
  }
}
