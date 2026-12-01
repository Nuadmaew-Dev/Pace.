import type { Display } from "./device-preferences";

export const widgetIds = ["clock", "stage", "controls", "progress", "next", "total"] as const;
export type WidgetId = typeof widgetIds[number];
export type LayoutWidget = { id: WidgetId; width: number; height: number; visible: boolean };
export type SavedLayout = { id: string; name: string; widgets: LayoutWidget[] };

export function baseWidgets(layout: Display["layout"]): LayoutWidget[] {
  const arrange: Record<Display["layout"], [WidgetId, number, number, boolean?][]> = {
    full: [["clock", 3, 2], ["stage", 1, 1], ["next", 1, 1], ["controls", 4, 1], ["progress", 3, 1], ["total", 1, 1]],
    focus: [["clock", 4, 2], ["stage", 2, 1], ["next", 2, 1], ["controls", 4, 1], ["progress", 4, 1, false], ["total", 4, 1, false]],
    compact: [["stage", 2, 1], ["next", 2, 1], ["clock", 4, 1], ["controls", 4, 1], ["progress", 2, 1], ["total", 2, 1, false]],
  };
  return arrange[layout].map(([id, width, height, visible = true]) => ({ id, width, height, visible }));
}

export function requiredWidget(id: WidgetId) {
  return id === "clock" || id === "controls";
}

export function normalizeLayouts(value: unknown): SavedLayout[] {
  if (!Array.isArray(value)) return [];
  const layoutIds = new Set<string>();
  return value.flatMap((entry): SavedLayout[] => {
    if (typeof entry?.id !== "string" || layoutIds.has(entry.id) || typeof entry.name !== "string" || !entry.name.trim() || !Array.isArray(entry.widgets)) return [];
    const ids = new Set<WidgetId>();
    const widgets = entry.widgets.flatMap((widget: LayoutWidget): LayoutWidget[] => {
      if (!widget || !widgetIds.includes(widget.id) || ids.has(widget.id)) return [];
      ids.add(widget.id);
      const width = Number.isInteger(widget.width) ? Math.max(1, Math.min(4, widget.width)) : 4;
      return [{ id: widget.id, width, height: widget.height === 2 ? 2 : 1, visible: requiredWidget(widget.id) || widget.visible !== false }];
    });
    for (const widget of baseWidgets("full")) if (!ids.has(widget.id)) widgets.push(widget);
    layoutIds.add(entry.id);
    return [{ id: entry.id, name: entry.name.trim().slice(0, 48), widgets }];
  });
}
