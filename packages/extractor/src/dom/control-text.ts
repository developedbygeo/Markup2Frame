import type { TextNode } from "@markup2frame/schema/types";
import { hasArea, insetBox, relativeTo } from "../geometry.ts";
import { addInsets } from "../layout/axes.ts";
import { isVisibleColor, parseColor } from "../styles/color.ts";
import { describeControlText } from "../text/control-text.ts";
import { mapTextAlign } from "../text/typography.ts";
import type { ControlState, ExtractionContext, PageBox, RunStyle } from "../types/index.ts";
import { nameForText } from "./naming.ts";
import { readBorderInsets, readPaddingInsets } from "./read-styles.ts";
import { readRunStyle } from "./run-style.ts";

type FormControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export function isFormControl(element: Element): element is FormControl {
  return (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement
  );
}

export function buildControlText(
  control: FormControl,
  style: CSSStyleDeclaration,
  controlBox: PageBox,
  controlNodeId: string,
  context: ExtractionContext,
): TextNode | null {
  const controlText = describeControlText(readControlState(control));
  const drawsItself = style.appearance !== "none";
  if (controlText.kind === "UNSUPPORTED" && drawsItself) {
    context.warnUnsupported(controlNodeId, [controlText.feature]);
  }
  if (control instanceof HTMLSelectElement && drawsItself) {
    context.warnUnsupported(controlNodeId, ["select: the arrow drawn by the browser"]);
  }

  const contentInsets = addInsets(readBorderInsets(style), readPaddingInsets(style));
  const contentBox = insetBox(controlBox, contentInsets);
  if (controlText.kind !== "TEXT" || !hasArea(contentBox)) {
    return null;
  }

  const runStyle = readControlRunStyle(control, controlText.isPlaceholder, context);
  context.recordFont(runStyle.font);
  return {
    id: context.nextNodeId(),
    type: "TEXT",
    name: nameForText(controlText.characters),
    ...relativeTo(contentBox, controlBox),
    characters: controlText.characters,
    autoResize: "NONE",
    align: mapTextAlign(style.textAlign),
    verticalAlign: controlText.isMultiLine ? "TOP" : "CENTER",
    maxLines: controlText.isMultiLine ? undefined : 1,
    truncation: controlText.isMultiLine ? undefined : "ENDING",
    runs: [{ start: 0, end: controlText.characters.length, ...runStyle }],
  };
}

function readControlState(control: FormControl): ControlState {
  const isSelect = control instanceof HTMLSelectElement;
  return {
    tag: control.tagName.toUpperCase(),
    type: control.type,
    value: control.value,
    placeholder: isSelect ? "" : control.placeholder,
    selectedLabel: isSelect ? (control.selectedOptions[0]?.text ?? null) : null,
  };
}

function readControlRunStyle(
  control: FormControl,
  isPlaceholder: boolean,
  context: ExtractionContext,
): RunStyle {
  const runStyle = readRunStyle(
    {
      text: "",
      isLineBreak: false,
      styleSource: control,
      isUnderlined: false,
      isStruckThrough: false,
      link: undefined,
    },
    context.isFontAvailable,
  );
  if (!isPlaceholder) {
    return runStyle;
  }
  const placeholderColor = parseColor(getComputedStyle(control, "::placeholder").color);
  return {
    ...runStyle,
    fills: isVisibleColor(placeholderColor) ? [{ type: "SOLID", color: placeholderColor }] : [],
  };
}
