import { defaultTimeline, limits, maxRepeats, normalizeSettings, normalizeTimeline, parseDuration, phaseKinds, presets, type IntervalStyle, type Settings, type TimelineItem } from "./timing";

export type Workout = { settings: Settings; intervalStyle: IntervalStyle; timeline: TimelineItem[] };
export type SavedWorkout = { id: string; name: string; workout: Workout };
export type TemplateWorkout = Pick<SavedWorkout, "name" | "workout">;
export const defaultWorkout: Workout = { settings: presets[0].settings, intervalStyle: "short", timeline: defaultTimeline };
export const maxTemplateBytes = 2 * 1024 * 1024;
const templateFormat = "nuadmaew-pace-workouts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function normalizeWorkout(value: unknown): Workout | null {
  if (!isRecord(value)) return null;
  return { settings: normalizeSettings(value.settings), timeline: normalizeTimeline(value.timeline),
    intervalStyle: value.intervalStyle === "advanced" ? "advanced" : "short" };
}

export function exportWorkoutTemplates(entries: TemplateWorkout[]) {
  return JSON.stringify({
    format: templateFormat, version: 1,
    workouts: entries.map(({ name, workout }) => ({ name, workout })),
  }, null, 2);
}

export function parseWorkoutTemplates(json: string): TemplateWorkout[] {
  const data: unknown = JSON.parse(json);
  if (!isRecord(data) || data.format !== templateFormat || data.version !== 1 || !Array.isArray(data.workouts) || !data.workouts.length) {
    throw new Error("Invalid workout template");
  }
  return data.workouts.map((entry) => {
    if (!isRecord(entry) || typeof entry.name !== "string" || !entry.name.trim() || entry.name.trim().length > 48 || !isRecord(entry.workout)) {
      throw new Error("Invalid workout name or data");
    }
    const { intervalStyle, settings, timeline } = entry.workout;
    if ((intervalStyle !== "short" && intervalStyle !== "advanced") || !isRecord(settings) || !Array.isArray(timeline) || !timeline.length) {
      throw new Error("Invalid workout settings");
    }
    for (const [key, [min, max]] of Object.entries(limits)) {
      const value = settings[key];
      if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) throw new Error("Invalid timer value");
    }
    let steps = 0;
    function validateStage(stage: unknown) {
      if (!isRecord(stage) || !phaseKinds.some((kind) => kind === stage.kind) || typeof stage.title !== "string" || stage.title.length > 60 ||
        typeof stage.duration !== "string" || stage.duration.length > 12 || (intervalStyle === "advanced" && parseDuration(stage.duration) === null)) {
        throw new Error("Invalid timeline stage");
      }
    }
    for (const item of timeline) {
      if (isRecord(item) && item.kind === "group") {
        if (!Array.isArray(item.rows) || !item.rows.length || typeof item.repeat !== "number" || !Number.isInteger(item.repeat) || item.repeat < 1 || item.repeat > maxRepeats) {
          throw new Error("Invalid repeat group");
        }
        item.rows.forEach(validateStage);
        steps += item.repeat * item.rows.length;
      } else {
        validateStage(item);
        steps++;
      }
      if (steps > 25000) throw new Error("Too many timeline stages");
    }
    return {
      name: entry.name.trim(),
      workout: { intervalStyle, settings: normalizeSettings(settings), timeline: normalizeTimeline(timeline) },
    };
  });
}

export function availableWorkoutName(name: string, names: ReadonlySet<string>) {
  let unique = name;
  for (let i = 2; names.has(unique.toLowerCase()); i++) {
    const suffix = ` (${i})`;
    unique = name.slice(0, 48 - suffix.length).trimEnd() + suffix;
  }
  return unique;
}

export function mergeWorkoutTemplates(entries: SavedWorkout[], templates: TemplateWorkout[]) {
  const names = new Set(entries.map(({ name }) => name.toLowerCase()));
  const added = templates.map(({ name, workout }) => {
    const unique = availableWorkoutName(name, names);
    names.add(unique.toLowerCase());
    return { id: crypto.randomUUID(), name: unique, workout };
  });
  return [...entries, ...added];
}

export function normalizeLibrary(value: unknown): SavedWorkout[] {
  if (!Array.isArray(value)) return [];
  const ids = new Set<string>();
  return value.flatMap((entry): SavedWorkout[] => {
    if (typeof entry?.id !== "string" || typeof entry.name !== "string" || !entry.name.trim() || !entry.workout || ids.has(entry.id)) return [];
    ids.add(entry.id);
    const workout = normalizeWorkout(entry.workout);
    if (!workout) return [];
    return [{
      id: entry.id, name: entry.name.trim().slice(0, 48),
      workout,
    }];
  });
}
