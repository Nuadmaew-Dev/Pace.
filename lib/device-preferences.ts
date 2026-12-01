export const layouts = ["full", "focus", "compact"] as const;
export const animations = ["scroll", "flip", "none"] as const;
export type Display = {
  layout: typeof layouts[number];
  animation: typeof animations[number];
  size: number | "auto";
  milliseconds: boolean; progress: boolean; rounds: boolean; next: boolean; keepAwake: boolean;
};
export const defaultDisplay: Display = {
  layout: "full", animation: "scroll", size: "auto",
  milliseconds: true, progress: true, rounds: true, next: true, keepAwake: true,
};

export function normalizeDisplay(value: unknown): Display {
  if (typeof value !== "object" || value === null) return defaultDisplay;
  const display = value as Partial<Display>;
  return {
    layout: display.layout === "focus" || display.layout === "compact" ? display.layout : "full",
    animation: display.animation === "flip" || display.animation === "none" ? display.animation : "scroll",
    size: typeof display.size === "number" && Number.isFinite(display.size) ? Math.round(Math.max(70, Math.min(140, display.size))) : "auto",
    milliseconds: display.milliseconds !== false, progress: display.progress !== false, rounds: display.rounds !== false,
    next: display.next !== false, keepAwake: display.keepAwake !== false,
  };
}

export const cueKinds = ["work", "rest", "complete"] as const;
export const cueTones = ["classic", "soft", "bright", "silent"] as const;
export type CueKind = typeof cueKinds[number];
export type Cue = { tone: typeof cueTones[number]; volume: number };
export type Cues = Record<CueKind, Cue>;
const classic: Cue = { tone: "classic", volume: 100 };
export const defaultCues: Cues = { work: classic, rest: classic, complete: classic };

export function normalizeCues(value: unknown): Cues {
  if (typeof value !== "object" || value === null) return defaultCues;
  const cues = value as Partial<Cues>;
  function normalize(cue: Cue | undefined): Cue {
    return {
      tone: cue?.tone === "soft" || cue?.tone === "bright" || cue?.tone === "silent" ? cue.tone : "classic",
      volume: typeof cue?.volume === "number" && Number.isFinite(cue.volume) ? Math.round(Math.max(0, Math.min(100, cue.volume))) : 100,
    };
  }
  return { work: normalize(cues.work), rest: normalize(cues.rest), complete: normalize(cues.complete) };
}
