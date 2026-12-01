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
export const cueTones = ["classic", "soft", "bright", "custom", "silent"] as const;
export const cueWaves = ["sine", "triangle", "square"] as const;
export const customCueControls = {
  frequency: { min: 220, max: 1760, step: 20 },
  duration: { min: 80, max: 600, step: 20 },
  repeats: { min: 1, max: 4, step: 1 },
};
export type CustomCue = Record<keyof typeof customCueControls, number> & { wave: typeof cueWaves[number] };
export type CueKind = typeof cueKinds[number];
export type Cue = { tone: typeof cueTones[number]; volume: number; custom: CustomCue };
export type Cues = Record<CueKind, Cue>;
const defaultCustom: CustomCue = { frequency: 660, duration: 180, repeats: 2, wave: "sine" };
const classic: Cue = { tone: "classic", volume: 100, custom: defaultCustom };
export const defaultCues: Cues = { work: classic, rest: classic, complete: classic };

export function normalizeCues(value: unknown): Cues {
  if (typeof value !== "object" || value === null) return defaultCues;
  const cues = value as Partial<Cues>;
  function normalize(cue: Cue | undefined): Cue {
    const custom = cue?.custom;
    function setting(key: keyof typeof customCueControls) {
      const value = custom?.[key];
      const { min, max, step } = customCueControls[key];
      if (typeof value !== "number" || !Number.isFinite(value)) return defaultCustom[key];
      const bounded = Math.min(max, Math.max(min, value));
      return min + Math.round((bounded - min) / step) * step;
    }
    return {
      tone: cue?.tone && cueTones.includes(cue.tone) ? cue.tone : "classic",
      volume: typeof cue?.volume === "number" && Number.isFinite(cue.volume) ? Math.round(Math.max(0, Math.min(100, cue.volume))) : 100,
      custom: {
        wave: custom?.wave && cueWaves.includes(custom.wave) ? custom.wave : defaultCustom.wave,
        frequency: setting("frequency"), duration: setting("duration"), repeats: setting("repeats"),
      },
    };
  }
  return { work: normalize(cues.work), rest: normalize(cues.rest), complete: normalize(cues.complete) };
}
