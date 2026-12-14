import { parseOverlayMessage } from "./messages.ts";
import { createOverlay } from "./overlay.ts";
import { hideScrollbars } from "./scrollbars.ts";
import type { Overlay } from "./types/index.ts";

const app = window.parent;
const isInsideThePreview = app !== window;

if (isInsideThePreview) {
  hideScrollbars();
  followTheApp(createOverlay());
}

function followTheApp(overlay: Overlay): void {
  window.addEventListener("message", (event) => {
    const message = event.source === app ? parseOverlayMessage(event.data) : null;
    switch (message?.type) {
      case "m2f:inspect":
        overlay.inspect(message.nodes, message.scale);
        return;
      case "m2f:focus":
        overlay.focus(message.nodeId);
        return;
      case "m2f:stop":
        overlay.stop();
    }
  });
}
