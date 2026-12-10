import { parsePixels } from "../styles/css-values.ts";
import type { BackgroundStyle, BorderSides, CornerRadii, EdgeInsets } from "../types/index.ts";

export function readBorderSides(style: CSSStyleDeclaration): BorderSides {
  return {
    top: { width: style.borderTopWidth, style: style.borderTopStyle, color: style.borderTopColor },
    right: {
      width: style.borderRightWidth,
      style: style.borderRightStyle,
      color: style.borderRightColor,
    },
    bottom: {
      width: style.borderBottomWidth,
      style: style.borderBottomStyle,
      color: style.borderBottomColor,
    },
    left: {
      width: style.borderLeftWidth,
      style: style.borderLeftStyle,
      color: style.borderLeftColor,
    },
  };
}

export function readCornerRadii(style: CSSStyleDeclaration): CornerRadii {
  return {
    topLeft: style.borderTopLeftRadius,
    topRight: style.borderTopRightRadius,
    bottomRight: style.borderBottomRightRadius,
    bottomLeft: style.borderBottomLeftRadius,
  };
}

export function readBackgroundStyle(style: CSSStyleDeclaration): BackgroundStyle {
  return {
    color: style.backgroundColor,
    image: style.backgroundImage,
    size: style.backgroundSize,
    repeat: style.backgroundRepeat,
  };
}

export function readPaddingInsets(style: CSSStyleDeclaration): EdgeInsets {
  return {
    top: pixels(style.paddingTop),
    right: pixels(style.paddingRight),
    bottom: pixels(style.paddingBottom),
    left: pixels(style.paddingLeft),
  };
}

export function readBorderInsets(style: CSSStyleDeclaration): EdgeInsets {
  return {
    top: pixels(style.borderTopWidth),
    right: pixels(style.borderRightWidth),
    bottom: pixels(style.borderBottomWidth),
    left: pixels(style.borderLeftWidth),
  };
}

function pixels(cssLength: string): number {
  return parsePixels(cssLength) ?? 0;
}

export function isPainted(style: CSSStyleDeclaration): boolean {
  return style.visibility === "visible";
}
