import { normalizeWorkout, type TemplateWorkout } from "./workout-library";

export type WorkoutRun = TemplateWorkout & {
  id: string;
  startedAt: number;
  elapsed: number;
  runningSince: number | null;
  skipped: boolean;
};
export type HistoryEntry = TemplateWorkout & { id: string; startedAt: number; elapsed: number; result: "completed" | "early" };

export function runDuration(run: WorkoutRun, now: number) {
  return run.elapsed + (run.runningSince === null ? 0 : Math.max(0, now - run.runningSince));
}

export function finishRun(run: WorkoutRun, now: number, completed: boolean, overshoot = 0): HistoryEntry {
  return {
    id: run.id, name: run.name, workout: run.workout, startedAt: run.startedAt,
    elapsed: Math.round(Math.max(0, runDuration(run, now) - overshoot)),
    result: completed && !run.skipped ? "completed" : "early",
  };
}

export function normalizeHistory(value: unknown): HistoryEntry[] {
  if (!Array.isArray(value)) return [];
  const ids = new Set<string>();
  return value.flatMap((entry): HistoryEntry[] => {
    if (typeof entry?.id !== "string" || ids.has(entry.id) || typeof entry.name !== "string" ||
      !Number.isFinite(entry.startedAt) || Math.abs(entry.startedAt) > 8.64e15 ||
      !Number.isFinite(entry.elapsed) || entry.elapsed < 0 ||
      (entry.result !== "completed" && entry.result !== "early")) return [];
    const workout = normalizeWorkout(entry.workout);
    if (!workout) return [];
    ids.add(entry.id);
    return [{ id: entry.id, name: entry.name.slice(0, 48), workout, startedAt: entry.startedAt, elapsed: entry.elapsed, result: entry.result }];
  });
}
