export const presets = [
  { name: "Tabata", settings: { prep: 10, work: 20, rest: 10, rounds: 8 } },
  { name: "HIIT", settings: { prep: 10, work: 40, rest: 20, rounds: 6 } },
  { name: "30/30", settings: { prep: 5, work: 30, rest: 30, rounds: 8 } },
] as const;

export type Settings = { prep: number; work: number; rest: number; rounds: number };
export const phaseKinds = ["prep", "work", "rest"] as const;
export type PhaseKind = typeof phaseKinds[number];
export type Phase = { kind: PhaseKind; title?: string; round: number; start: number; end: number };
export type Clock = { elapsed: number; startedAt: number | null };
export type TimelineRow = { id: string; title: string; kind: PhaseKind; duration: string };
export type IntervalStyle = "short" | "advanced";
type PlanStep = { kind: PhaseKind; title?: string; seconds: number; round: number };

export const emptyClock: Clock = { elapsed: 0, startedAt: null };
export const limits = { prep: [0, 600], work: [1, 3599], rest: [0, 3599], rounds: [1, 99] } as const;
export const maxTimelineSeconds = 9999 * 60 + 59;
export const defaultTimeline: TimelineRow[] = [
  { id: "stage-0", title: "", kind: "work", duration: "05:00" },
  { id: "stage-1", title: "", kind: "work", duration: "10:00" },
];

export function boundedSetting(key: keyof Settings, value: number, fallback: number) {
  if (!Number.isFinite(value)) return fallback;
  const [min, max] = limits[key];
  return Math.min(max, Math.max(min, Math.trunc(value)));
}

export function normalizeSettings(value: unknown): Settings {
  const defaults = presets[0].settings;
  if (typeof value !== "object" || value === null) return { ...defaults };
  const settings = value as Partial<Settings>;
  return {
    prep: boundedSetting("prep", settings.prep ?? NaN, defaults.prep),
    work: boundedSetting("work", settings.work ?? NaN, defaults.work),
    rest: boundedSetting("rest", settings.rest ?? NaN, defaults.rest),
    rounds: boundedSetting("rounds", settings.rounds ?? NaN, defaults.rounds),
  };
}

export function parseDuration(text: string) {
  const match = /^(\d{1,4})(?::([0-5]?\d))?$/.exec(text.trim());
  if (!match) return null;
  return (Number(match[1]) * 60 + Number(match[2] ?? 0)) || null;
}

export function normalizeTimeline(value: unknown): TimelineRow[] {
  if (!Array.isArray(value)) return defaultTimeline;
  const timeline = value.flatMap((entry, index): TimelineRow[] => {
    if (typeof entry !== "object" || entry === null || typeof entry.duration !== "string") return [];
    const kind = entry.kind === "prep" || entry.kind === "rest" ? entry.kind : "work";
    return [{
      id: `stage-${index}`, kind,
      title: typeof entry.title === "string" ? entry.title.slice(0, 60) : "",
      duration: entry.duration.slice(0, 12),
    }];
  });
  return timeline.length ? timeline : defaultTimeline;
}

function buildPlan(steps: PlanStep[]) {
  const phases: Phase[] = [];
  let total = 0;
  for (const { kind, title, seconds, round } of steps) {
    if (seconds <= 0) continue;
    const end = total + seconds * 1000;
    phases.push({ kind, title, round, start: total, end });
    total = end;
  }
  return { phases, total };
}

export function makePlan(settings: Settings) {
  const steps: PlanStep[] = [{ kind: "prep", seconds: settings.prep, round: 1 }];
  for (let round = 1; round <= settings.rounds; round++) {
    steps.push({ kind: "work", seconds: settings.work, round });
    if (round < settings.rounds) steps.push({ kind: "rest", seconds: settings.rest, round });
  }
  return buildPlan(steps);
}

export function makeTimelinePlan(rows: TimelineRow[]) {
  const steps: PlanStep[] = [];
  for (const row of rows) {
    const seconds = parseDuration(row.duration);
    if (seconds === null) return null;
    steps.push({ kind: row.kind, title: row.title.trim(), seconds, round: steps.length + 1 });
  }
  return steps.length ? buildPlan(steps) : null;
}

export function elapsedAt(clock: Clock, now: number) {
  return clock.elapsed + (clock.startedAt === null ? 0 : Math.max(0, now - clock.startedAt));
}

export function formatTime(ms: number) {
  const seconds = Math.floor(Math.max(0, ms) / 1000);
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function formatMilliseconds(ms: number) {
  return `.${String(Math.floor(Math.max(0, ms)) % 1000).padStart(3, "0")}`;
}
