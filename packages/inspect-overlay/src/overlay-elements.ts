import type { InspectedNode } from "./types/index.ts";

const HOST_TAG = "m2f-inspect-overlay";
const STYLES = `
  :host {
    position: fixed;
    inset: 0;
    z-index: 2147483647;
    pointer-events: none;
  }
  [hidden] { display: none; }
  .outline, .popover {
    position: absolute;
    box-sizing: border-box;
  }
  .outline {
    outline: calc(2px * var(--zoom)) solid #2563eb;
    outline-offset: calc(-1px * var(--zoom));
    background: rgba(37, 99, 235, 0.08);
  }
  .popover {
    max-width: calc(340px * var(--zoom));
    padding: calc(6px * var(--zoom)) calc(8px * var(--zoom));
    border-radius: calc(6px * var(--zoom));
    background: #18181b;
    color: #fafafa;
    font: calc(12px * var(--zoom)) / 1.4 system-ui, sans-serif;
    text-align: left;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .kind {
    margin-right: 0.5em;
    color: #93c5fd;
    font-size: 0.85em;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .name { font-weight: 600; }
  .detail { color: #d4d4d8; }
  .warning { color: #fcd34d; }
`;

export interface OverlayElements {
  host: HTMLElement;
  outline: HTMLElement;
  popover: HTMLElement;
}

export function createOverlayElements(): OverlayElements {
  const host = document.createElement(HOST_TAG);
  const style = document.createElement("style");
  style.textContent = STYLES;
  const outline = block("outline");
  const popover = block("popover");

  host.attachShadow({ mode: "closed" }).append(style, outline, popover);
  return { host, outline, popover };
}

export function describeInPopover(popover: HTMLElement, node: InspectedNode): void {
  const heading = block("heading");
  heading.append(inline("kind", node.kind), inline("name", node.name));

  popover.replaceChildren(
    heading,
    ...node.details.map((detail) => block("detail", detail)),
    ...node.warnings.map((warning) => block("warning", `⚠ ${warning}`)),
  );
}

function block(className: string, text = ""): HTMLElement {
  return labelled(document.createElement("div"), className, text);
}

function inline(className: string, text: string): HTMLElement {
  return labelled(document.createElement("span"), className, text);
}

function labelled(element: HTMLElement, className: string, text: string): HTMLElement {
  element.className = className;
  element.textContent = text;
  return element;
}
