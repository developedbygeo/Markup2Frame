import { nodeAt } from "./hit-test.ts";
import { createOverlayElements, describeInPopover } from "./overlay-elements.ts";
import { placePopover } from "./popover-position.ts";
import type { Box, InspectedNode, Overlay, Point } from "./types/index.ts";

const POPOVER_MARGIN = 6;

export function createOverlay(): Overlay {
  const { host, outline, popover } = createOverlayElements();
  let nodes: InspectedNode[] = [];
  let zoom = 1;
  let shownNode: InspectedNode | null = null;

  function show(node: InspectedNode | null): void {
    if (node !== null && node !== shownNode) {
      describeInPopover(popover, node);
    }
    shownNode = node;
    render();
  }

  function render(): void {
    outline.hidden = shownNode === null;
    popover.hidden = shownNode === null;
    if (shownNode === null) {
      return;
    }

    const target: Box = {
      x: shownNode.x - window.scrollX,
      y: shownNode.y - window.scrollY,
      width: shownNode.width,
      height: shownNode.height,
    };
    moveTo(outline, target);
    outline.style.width = `${target.width}px`;
    outline.style.height = `${target.height}px`;

    const popoverSize = { width: popover.offsetWidth, height: popover.offsetHeight };
    const view = document.documentElement;
    const viewSize = { width: view.clientWidth, height: view.clientHeight };
    moveTo(popover, placePopover(target, popoverSize, viewSize, POPOVER_MARGIN * zoom));
  }

  function followPointer(event: MouseEvent): void {
    show(nodeAt(nodes, { x: event.pageX, y: event.pageY }));
  }

  function hide(): void {
    show(null);
  }

  function inspect(inspectedNodes: InspectedNode[], scale: number): void {
    nodes = inspectedNodes;
    zoom = 1 / scale;
    host.style.setProperty("--zoom", String(zoom));
    shownNode = null;

    if (!host.isConnected) {
      document.documentElement.append(host);
      document.addEventListener("mousemove", followPointer, true);
      document.documentElement.addEventListener("mouseleave", hide);
      window.addEventListener("scroll", render, true);
    }
    render();
  }

  function focus(nodeId: string): void {
    const node = nodes.find((candidate) => candidate.id === nodeId);
    if (node === undefined) {
      return;
    }

    const view = document.documentElement;
    window.scrollTo({
      left: Math.max(0, node.x - (view.clientWidth - node.width) / 2),
      top: Math.max(0, node.y - (view.clientHeight - node.height) / 2),
    });
    show(node);
  }

  function stop(): void {
    nodes = [];
    shownNode = null;
    host.remove();
    document.removeEventListener("mousemove", followPointer, true);
    document.documentElement.removeEventListener("mouseleave", hide);
    window.removeEventListener("scroll", render, true);
  }

  return { inspect, focus, stop };
}

function moveTo(element: HTMLElement, position: Point): void {
  element.style.left = `${position.x}px`;
  element.style.top = `${position.y}px`;
}
