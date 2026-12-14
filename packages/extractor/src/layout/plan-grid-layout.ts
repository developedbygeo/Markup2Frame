import type { AutoLayout, GridCell } from "@markup2frame/schema/types";
import type {
  ChildPlacement,
  GridContainerStyle,
  GridLayoutInput,
  GridLayoutOutcome,
  LayoutChild,
  TrackEdges,
  TrackPlacement,
} from "../types/index.ts";
import { addInsets } from "./axes.ts";
import { stretchesAcrossContainer } from "./flex-mapping.ts";
import { locateInTracks, spannedSize, spansOverlap, trackEdgesOf } from "./grid-cells.ts";
import { mapGridTracks } from "./grid-tracks.ts";
import { planAutoLayout } from "./plan-auto-layout.ts";
import { toColumnInput } from "./single-column-grid.ts";
import { isLeftToLayout } from "./specified-size.ts";

const SIZE_TOLERANCE = 0.5;

interface CellSpans {
  columns: TrackPlacement;
  rows: TrackPlacement;
}

interface CellChild {
  child: LayoutChild;
  cell: CellSpans;
}

interface GridTracks {
  columns: TrackEdges[];
  rows: TrackEdges[];
}

export function planGridLayout(input: GridLayoutInput): GridLayoutOutcome {
  const { style, frameSize } = input;
  const columnInput = toColumnInput(input);
  const columnPlan = columnInput === null ? null : planAutoLayout(columnInput);
  if (columnPlan !== null) {
    return { plan: columnPlan };
  }
  if (style.columnSizes.length === 0 || style.rowSizes.length === 0) {
    return { fallbackReason: "its tracks could not be read" };
  }
  if (input.children.some((child) => child.hint.isOutOfFlow)) {
    return { fallbackReason: "one of its children is positioned absolutely" };
  }

  const insets = addInsets(style.border, style.padding);
  const tracks: GridTracks = {
    columns: trackEdgesOf(style.columnSizes, style.columnGap, insets.left),
    rows: trackEdgesOf(style.rowSizes, style.rowGap, insets.top),
  };
  const cellChildren: CellChild[] = [];
  for (const child of input.children) {
    const cell = locateCell(child, tracks);
    if (cell === null) {
      return { fallbackReason: "a child is not at the start, centre or end of its cell" };
    }
    cellChildren.push({ child, cell });
  }
  if (anyCellsOverlap(cellChildren.map((cellChild) => cellChild.cell))) {
    return { fallbackReason: "two children share a grid cell" };
  }

  const contentWidth = frameSize.width - insets.left - insets.right;
  const contentHeight = frameSize.height - insets.top - insets.bottom;
  const layout: AutoLayout = {
    mode: "GRID",
    gap: style.columnGap,
    counterGap: style.rowGap,
    padding: [style.padding.top, style.padding.right, style.padding.bottom, style.padding.left],
    primaryAlign: "MIN",
    counterAlign: "MIN",
    grid: {
      columns: mapGridTracks(
        style.columnSizes,
        style.columnTemplate,
        style.columnGap,
        contentWidth,
      ),
      rows: mapGridTracks(style.rowSizes, style.rowTemplate, style.rowGap, contentHeight),
    },
  };
  return {
    plan: {
      layout,
      sizing: { h: "FIXED", v: "FIXED" },
      placements: cellChildren.map((cellChild) => placeInCell(cellChild, tracks, style)),
    },
  };
}

function locateCell(child: LayoutChild, tracks: GridTracks): CellSpans | null {
  const { box } = child;
  const columns = locateInTracks(box.x, box.x + box.width, tracks.columns);
  const rows = locateInTracks(box.y, box.y + box.height, tracks.rows);
  return columns === null || rows === null ? null : { columns, rows };
}

function anyCellsOverlap(cells: CellSpans[]): boolean {
  return cells.some((cell, index) =>
    cells
      .slice(index + 1)
      .some(
        (laterCell) =>
          spansOverlap(cell.columns, laterCell.columns) && spansOverlap(cell.rows, laterCell.rows),
      ),
  );
}

function placeInCell(
  { child, cell }: CellChild,
  tracks: GridTracks,
  style: GridContainerStyle,
): ChildPlacement {
  const { hint, box, fillableAxes } = child;
  const { width, height } = hint.specifiedSizes;
  const stretchesHorizontally =
    width === "FULL" ||
    (isLeftToLayout(width) && stretchesAcrossContainer(hint.justifySelf, style.justifyItems));
  const stretchesVertically =
    height === "FULL" ||
    (isLeftToLayout(height) && stretchesAcrossContainer(hint.alignSelf, style.alignItems));

  return {
    id: child.id,
    isOutOfFlow: false,
    fillsHorizontally:
      fillableAxes.horizontal &&
      stretchesHorizontally &&
      isSameSize(box.width, spannedSize(cell.columns, tracks.columns)),
    fillsVertically:
      fillableAxes.vertical &&
      stretchesVertically &&
      isSameSize(box.height, spannedSize(cell.rows, tracks.rows)),
    grows: false,
    gridCell: toGridCell(cell),
  };
}

function toGridCell(cell: CellSpans): GridCell {
  return {
    row: cell.rows.index,
    column: cell.columns.index,
    rowSpan: cell.rows.span > 1 ? cell.rows.span : undefined,
    columnSpan: cell.columns.span > 1 ? cell.columns.span : undefined,
    horizontalAlign: cell.columns.align === "MIN" ? undefined : cell.columns.align,
    verticalAlign: cell.rows.align === "MIN" ? undefined : cell.rows.align,
  };
}

function isSameSize(first: number, second: number): boolean {
  return Math.abs(first - second) <= SIZE_TOLERANCE;
}
