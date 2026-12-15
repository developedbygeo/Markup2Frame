import type { FrameNode, Node, TextNode } from "@markup2frame/schema/types";

const BOX_TOLERANCE = 0.5;

export function collapseWrapper(frame: FrameNode): Node {
  const [onlyChild, ...otherChildren] = frame.children;
  if (onlyChild === undefined || otherChildren.length > 0 || paintsAnything(frame)) {
    return frame;
  }

  if (coversFrame(onlyChild, frame)) {
    return takeFramePlace(onlyChild, frame);
  }
  if (onlyChild.type === "TEXT" && canFillFrameWidth(onlyChild, frame)) {
    const widenedText: TextNode = { ...onlyChild, width: frame.width, autoResize: "HEIGHT" };
    return takeFramePlace(widenedText, frame);
  }
  return frame;
}

function paintsAnything(frame: FrameNode): boolean {
  return (
    frame.fills.length > 0 ||
    frame.strokes !== undefined ||
    (frame.effects?.length ?? 0) > 0 ||
    frame.opacity !== undefined ||
    frame.blendMode !== undefined ||
    frame.clipsContent === true
  );
}

function takeFramePlace<Child extends Node>(child: Child, frame: FrameNode): Child {
  return {
    ...child,
    x: frame.x,
    y: frame.y,
    rotation: combinedRotation(frame.rotation, child.rotation),
    sizing: undefined,
    layoutGrow: undefined,
    layoutPositioning: undefined,
  };
}

function combinedRotation(
  frameRotation: number | undefined,
  childRotation: number | undefined,
): number | undefined {
  if (frameRotation === undefined && childRotation === undefined) {
    return undefined;
  }
  return (frameRotation ?? 0) + (childRotation ?? 0);
}

function coversFrame(child: Node, frame: FrameNode): boolean {
  return (
    isClose(child.x, 0) &&
    isClose(child.y, 0) &&
    isClose(child.width, frame.width) &&
    isClose(child.height, frame.height)
  );
}

function canFillFrameWidth(text: TextNode, frame: FrameNode): boolean {
  const spansFrameHeight = isClose(text.y, 0) && isClose(text.height, frame.height);
  return spansFrameHeight && isWhereAlignmentPutsIt(text, frame.width);
}

function isWhereAlignmentPutsIt(text: TextNode, frameWidth: number): boolean {
  const freeSpace = frameWidth - text.width;
  switch (text.align) {
    case "LEFT":
    case "JUSTIFIED":
      return isClose(text.x, 0);
    case "CENTER":
      return isClose(text.x, freeSpace / 2);
    case "RIGHT":
      return isClose(text.x, freeSpace);
  }
}

function isClose(first: number, second: number): boolean {
  return Math.abs(first - second) <= BOX_TOLERANCE;
}
