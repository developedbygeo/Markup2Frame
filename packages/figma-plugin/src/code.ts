import { buildTree } from "./build/build-tree.ts";
import { loadConnection, saveConnection } from "./figma/connection-storage.ts";
import { createFigmaAdapter } from "./figma/figma-adapter.ts";
import { presentRoots, removeUnfinishedLayers, summarise } from "./figma/present-result.ts";
import type { MainMessage, PreparedDesign, UiMessage } from "./types/index.ts";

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
    case "build":
      await buildDesign(message);
  }
}

async function buildDesign(design: PreparedDesign): Promise<void> {
  const adapter = createFigmaAdapter();
  const imageBytesByAssetId = new Map(design.images.map((image) => [image.assetId, image.bytes]));

  try {
    const result = await buildTree(design.tree, adapter, {
      imageBytesByAssetId,
      onProgress: (progress) => {
        send({ type: "progress", ...progress });
      },
    });

    presentRoots(result.roots);
    figma.notify(summarise(result.nodeCount, result.warnings.length));
    send({
      type: "built",
      etag: design.etag,
      nodeCount: result.nodeCount,
      warnings: result.warnings,
    });
  } catch (thrown) {
    removeUnfinishedLayers(adapter.createdNodes);
    const message = thrown instanceof Error ? thrown.message : String(thrown);
    figma.notify(`The design could not be built: ${message}`, { error: true });
    send({ type: "failed", etag: design.etag, message });
  }
}
