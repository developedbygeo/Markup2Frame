import type { AutoLayoutInput, GridLayoutInput } from "../types/index.ts";

export function toColumnInput(input: GridLayoutInput): AutoLayoutInput | null {
  const { style } = input;
  if (style.columnSizes.length !== 1) {
    return null;
  }
  return {
    frameSize: input.frameSize,
    ownSizes: input.ownSizes,
    stacksBlockFlow: false,
    style: {
      display: "flex",
      flexDirection: "column",
      flexWrap: "nowrap",
      justifyContent: style.alignContent,
      alignItems: style.justifyItems,
      rowGap: style.rowGap,
      columnGap: style.columnGap,
      padding: style.padding,
      border: style.border,
    },
    children: input.children.map((child) => ({
      ...child,
      hint: { ...child.hint, alignSelf: child.hint.justifySelf, flexGrow: 0 },
    })),
  };
}
