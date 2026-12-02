import type { Display } from "./device-preferences";

export const boardSize = 8;
export const widgetIds = ["clock", "stage", "controls", "progress", "next", "total"] as const;
export type WidgetId = typeof widgetIds[number];
export type Cell = { column: number; row: number };
export type LayoutWidget = { id: WidgetId; width: number; height: number; position: Cell | null };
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
  return cell.column >= column && cell.column < column + widget.width && cell.row >= row && cell.row < row + widget.height;
}

export function canPlace(widgets: LayoutWidget[], { id, width, height, position }: PlacedWidget) {
  const { column, row } = position;
  const min = minWidgetSize(id);
  if (![column, row, width, height].every(Number.isInteger) ||
    column < 0 || row < 0 || width < min || height < min || column + width > boardSize || row + height > boardSize) return false;
  return !widgets.some((widget) => {
    if (!widget.position || widget.id === id) return false;
    const other = widget.position;
    return column < other.column + widget.width && column + width > other.column &&
      row < other.row + widget.height && row + height > other.row;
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
    id, width: size, height: size, position: column === undefined || row === undefined ? null : { column, row },
  }));
}

type OldWidget = { id: WidgetId; width?: number; height?: number; visible?: boolean; size?: number; position?: Cell | null };

function normalizeWidgets(value: OldWidget[]): LayoutWidget[] {
  const entries = new Map<WidgetId, OldWidget>();
  for (const widget of value) {
    if (widget && widgetIds.includes(widget.id) && !entries.has(widget.id)) entries.set(widget.id, widget);
  }

  // Place required blocks first for older layouts that had order but no grid coordinates.
  const widgets: LayoutWidget[] = [];
  const oldOrder = [...entries.keys()];
  const order = oldOrder.some((id) => entries.get(id)?.position === undefined)
    ? [...new Set<WidgetId>(["clock", "controls", ...oldOrder, ...widgetIds])]
    : [...new Set([...oldOrder, ...widgetIds])];
  for (const id of order) {
    const raw = entries.get(id);
    const min = minWidgetSize(id);
    const dimension = (value: number | undefined) =>
      typeof value === "number" && Number.isInteger(value) ? Math.min(boardSize, Math.max(min, value)) : min;
    const width = dimension(raw?.width ?? raw?.size);
    const height = dimension(raw?.height ?? raw?.size);
    const widget: LayoutWidget = { id, width, height, position: null };
    if (!raw || raw.position === null || (raw.position === undefined && raw.visible === false && min === 1)) {
      widgets.push(widget);
      continue;
    }
    if (raw.position && canPlace(widgets, { ...widget, position: raw.position })) {
      widget.position = raw.position;
    } else {
      for (let shrink = 0; shrink <= Math.max(width, height) - min; shrink++) {
        const candidate = { ...widget, width: Math.max(min, width - shrink), height: Math.max(min, height - shrink) };
        const position = firstAvailableCell(widgets, candidate);
        if (position) {
          Object.assign(widget, candidate, { position });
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
