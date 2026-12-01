import type { Display } from "./device-preferences";

export const boardSize = 8;
export const widgetIds = ["clock", "stage", "controls", "progress", "next", "total"] as const;
export type WidgetId = typeof widgetIds[number];
export type Cell = { column: number; row: number };
export type LayoutWidget = { id: WidgetId; size: number; position: Cell | null };
export type PlacedWidget = LayoutWidget & { position: Cell };
export type SavedLayout = { id: string; name: string; widgets: LayoutWidget[] };

export const boardCells = Array.from({ length: boardSize * boardSize }, (_, i): Cell => ({
  column: i % boardSize, row: Math.floor(i / boardSize),
}));

export function minWidgetSize(id: WidgetId) {
  return id === "clock" || id === "controls" ? 2 : 1;
}

export function isPlaced(widget: LayoutWidget): widget is PlacedWidget {
  return widget.position !== null;
}

export function containsCell(widget: PlacedWidget, cell: Cell) {
  const { column, row } = widget.position;
  return cell.column >= column && cell.column < column + widget.size && cell.row >= row && cell.row < row + widget.size;
}

export function canPlace(widgets: LayoutWidget[], { id, size, position }: PlacedWidget) {
  const { column, row } = position;
  if (!Number.isInteger(column) || !Number.isInteger(row) || !Number.isInteger(size) ||
    column < 0 || row < 0 || size < minWidgetSize(id) || column + size > boardSize || row + size > boardSize) return false;
  return !widgets.some((widget) => {
    if (!widget.position || widget.id === id) return false;
    const other = widget.position;
    return column < other.column + widget.size && column + size > other.column &&
      row < other.row + widget.size && row + size > other.row;
  });
}

export function firstAvailableCell(widgets: LayoutWidget[], widget: LayoutWidget) {
  return boardCells.find((position) => canPlace(widgets, { ...widget, position }));
}

export function layoutReady(widgets: LayoutWidget[]) {
  return ["clock", "controls"].every((id) => widgets.some((widget) => widget.id === id && isPlaced(widget)));
}

export function baseWidgets(layout: Display["layout"]): LayoutWidget[] {
  const arrange: Record<Display["layout"], [WidgetId, number, number?, number?][]> = {
    full: [["clock", 5, 0, 0], ["stage", 3, 5, 0], ["next", 2, 5, 3], ["controls", 3, 0, 5], ["progress", 2, 3, 5], ["total", 2, 5, 5]],
    focus: [["clock", 5, 0, 0], ["stage", 2, 5, 3], ["next", 2, 5, 5], ["controls", 3, 5, 0], ["progress", 2], ["total", 2]],
    compact: [["clock", 4, 0, 0], ["stage", 2, 0, 4], ["next", 2, 2, 4], ["controls", 3, 4, 0], ["progress", 2, 4, 4], ["total", 2]],
  };
  return arrange[layout].map(([id, size, column, row]) => ({
    id, size, position: column === undefined || row === undefined ? null : { column, row },
  }));
}

type OldWidget = { id: WidgetId; width?: number; height?: number; visible?: boolean; size?: number; position?: Cell | null };

function normalizeWidgets(value: OldWidget[]): LayoutWidget[] {
  const entries = new Map<WidgetId, OldWidget>();
  for (const widget of value) {
    if (widget && widgetIds.includes(widget.id) && !entries.has(widget.id)) entries.set(widget.id, widget);
  }

  // Older layouts specified ordered rectangles. Place the required blocks first so
  // the timer stays usable, then fit the other blocks in their original order.
  const widgets: LayoutWidget[] = [];
  const oldOrder = [...entries.keys()];
  const order = oldOrder.some((id) => entries.get(id)?.size === undefined)
    ? [...new Set<WidgetId>(["clock", "controls", ...oldOrder, ...widgetIds])]
    : [...new Set([...oldOrder, ...widgetIds])];
  for (const id of order) {
    const raw = entries.get(id);
    const min = minWidgetSize(id);
    const rawSize = raw?.size ?? Math.max(Number(raw?.width ?? min), Number(raw?.height ?? min));
    const size = Number.isInteger(rawSize) ? Math.min(boardSize, Math.max(min, rawSize)) : min;
    const widget: LayoutWidget = { id, size, position: null };
    if (!raw || raw.position === null || (raw.size === undefined && raw.visible === false && min === 1)) {
      widgets.push(widget);
      continue;
    }
    if (raw.position && canPlace(widgets, { ...widget, position: raw.position })) {
      widget.position = raw.position;
    } else {
      for (let candidate = size; candidate >= min; candidate--) {
        const position = firstAvailableCell(widgets, { ...widget, size: candidate });
        if (position) {
          widget.size = candidate;
          widget.position = position;
          break;
        }
      }
    }
    widgets.push(widget);
  }
  return widgets;
}

export function normalizeLayouts(value: unknown): SavedLayout[] {
  if (!Array.isArray(value)) return [];
  const layoutIds = new Set<string>();
  return value.flatMap((entry): SavedLayout[] => {
    if (typeof entry?.id !== "string" || layoutIds.has(entry.id) || typeof entry.name !== "string" || !entry.name.trim() || !Array.isArray(entry.widgets)) return [];
    layoutIds.add(entry.id);
    return [{ id: entry.id, name: entry.name.trim().slice(0, 48), widgets: normalizeWidgets(entry.widgets) }];
  });
}
