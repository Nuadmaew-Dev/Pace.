import { normalizeSettings, normalizeTimeline, type IntervalStyle, type Settings, type TimelineItem } from "./timing";

export type Workout = { settings: Settings; intervalStyle: IntervalStyle; timeline: TimelineItem[] };
export type SavedWorkout = { id: string; name: string; workout: Workout };

export function normalizeLibrary(value: unknown): SavedWorkout[] {
  if (!Array.isArray(value)) return [];
  const ids = new Set<string>();
  return value.flatMap((entry): SavedWorkout[] => {
    if (typeof entry?.id !== "string" || typeof entry.name !== "string" || !entry.name.trim() || !entry.workout || ids.has(entry.id)) return [];
    ids.add(entry.id);
    const { settings, intervalStyle, timeline } = entry.workout;
    return [{
      id: entry.id, name: entry.name.trim().slice(0, 48),
      workout: { settings: normalizeSettings(settings), intervalStyle: intervalStyle === "advanced" ? "advanced" : "short", timeline: normalizeTimeline(timeline) },
    }];
  });
}
