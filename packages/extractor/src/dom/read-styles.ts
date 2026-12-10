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

export function readBorderAndPaddingInsets(style: CSSStyleDeclaration): EdgeInsets {
  const pixels = (cssLength: string): number => parsePixels(cssLength) ?? 0;

  return {
    top: pixels(style.borderTopWidth) + pixels(style.paddingTop),
    right: pixels(style.borderRightWidth) + pixels(style.paddingRight),
    bottom: pixels(style.borderBottomWidth) + pixels(style.paddingBottom),
    left: pixels(style.borderLeftWidth) + pixels(style.paddingLeft),
  };
}

export function isPainted(style: CSSStyleDeclaration): boolean {
  return style.visibility === "visible";
}
