import type { AutoLayout } from "@markup2frame/schema/types";
import type { FlexContainerStyle } from "../types/index.ts";

const MODE_BY_FLEX_DIRECTION: Partial<Record<string, AutoLayout["mode"]>> = {
  row: "HORIZONTAL",
  column: "VERTICAL",
};

const PRIMARY_ALIGN_BY_JUSTIFY_CONTENT: Partial<Record<string, AutoLayout["primaryAlign"]>> = {
  normal: "MIN",
  start: "MIN",
  left: "MIN",
  "flex-start": "MIN",
  "flow-start": "MIN",
  center: "CENTER",
  end: "MAX",
  right: "MAX",
  "flex-end": "MAX",
  "flow-end": "MAX",
  "space-between": "SPACE_BETWEEN",
};

const COUNTER_ALIGN_BY_ALIGN_ITEMS: Partial<Record<string, AutoLayout["counterAlign"]>> = {
  normal: "MIN",
  stretch: "MIN",
  start: "MIN",
  "flex-start": "MIN",
  "flow-start": "MIN",
  center: "CENTER",
  end: "MAX",
  "flex-end": "MAX",
  "flow-end": "MAX",
  baseline: "BASELINE",
};

export function mapFlexContainer(style: FlexContainerStyle): AutoLayout | null {
  const isFlexContainer = style.display === "flex" || style.display === "inline-flex";
  const mode = MODE_BY_FLEX_DIRECTION[style.flexDirection];
  const primaryAlign = PRIMARY_ALIGN_BY_JUSTIFY_CONTENT[style.justifyContent];
  const counterAlign = COUNTER_ALIGN_BY_ALIGN_ITEMS[style.alignItems];
  if (
    !isFlexContainer ||
    mode === undefined ||
    primaryAlign === undefined ||
    counterAlign === undefined
  ) {
    return null;
  }

  const isHorizontal = mode === "HORIZONTAL";
  const wraps = style.flexWrap === "wrap";
  const hasUnsupportedWrap = style.flexWrap === "wrap-reverse" || (wraps && !isHorizontal);
  const hasUnsupportedBaseline = counterAlign === "BASELINE" && !isHorizontal;
  if (hasUnsupportedWrap || hasUnsupportedBaseline) {
    return null;
  }

  const { padding } = style;
  return {
    mode,
    wrap: wraps ? true : undefined,
    gap: isHorizontal ? style.columnGap : style.rowGap,
    counterGap: wraps ? style.rowGap : undefined,
    padding: [padding.top, padding.right, padding.bottom, padding.left],
    primaryAlign,
    counterAlign,
  };
}

export function stretchesAcrossContainer(alignSelf: string, alignItems: string): boolean {
  const inheritsFromContainer = alignSelf === "auto" || alignSelf === "normal";
  const effectiveAlignment = inheritsFromContainer ? alignItems : alignSelf;
  return effectiveAlignment === "stretch" || effectiveAlignment === "normal";
}
