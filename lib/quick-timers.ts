import { maxRepeats, maxTimelineSeconds } from "@/lib/timing";

export const quickModes = ["countdown", "emom", "amrap"] as const;
export type QuickMode = typeof quickModes[number];
export type QuickSettings = { countdown: number; emom: number; amrap: number; overtime: boolean };
export const defaultQuickSettings: QuickSettings = { countdown: 300, emom: 10, amrap: 600, overtime: false };

export function normalizeQuickSettings(value: unknown): QuickSettings {
  const settings = value && typeof value === "object" ? value as Partial<QuickSettings> : {};
  function bounded(mode: QuickMode, max: number) {
    const number = settings[mode];
    return typeof number === "number" && Number.isFinite(number)
      ? Math.max(1, Math.min(max, Math.trunc(number)))
      : defaultQuickSettings[mode];
  }
  return {
    countdown: bounded("countdown", maxTimelineSeconds),
    emom: bounded("emom", maxRepeats),
    amrap: bounded("amrap", maxTimelineSeconds),
    overtime: settings.overtime === true,
  };
}

export function quickTimerState(mode: QuickMode, settings: QuickSettings, elapsed: number) {
  const minute = 60_000;
  const emom = mode === "emom";
  const total = emom ? settings.emom * minute : settings[mode] * 1000;
  const expired = elapsed >= total;
  const overtime = expired && mode === "countdown" && settings.overtime;
  const complete = expired && !overtime;
  const round = Math.min(settings.emom, Math.floor(elapsed / minute) + 1);
  const segmentElapsed = emom ? elapsed % minute : elapsed;
  const segmentDuration = emom ? minute : total;
  return {
    expired, overtime, complete, round,
    remaining: overtime ? elapsed - total : expired ? 0 : segmentDuration - segmentElapsed,
    progress: expired ? 1 : segmentElapsed / segmentDuration,
  };
}

export const quickTranslations = {
  en: {
    countdown: "Countdown", emom: "EMOM", amrap: "AMRAP",
    help: {
      countdown: "Set one duration and get a cue when it ends.",
      emom: "Start a new round at the cue every minute.",
      amrap: "Complete as many rounds as you can before time runs out.",
    },
    duration: "Duration", overtime: "Overtime", allowOvertime: "Keep counting after zero",
    addRound: "Add round", completedRounds: "Rounds completed",
  },
  th: {
    countdown: "นับถอยหลัง", emom: "EMOM", amrap: "AMRAP",
    help: {
      countdown: "ตั้งระยะเวลา แล้วฟังเสียงเตือนเมื่อครบเวลา",
      emom: "เริ่มรอบใหม่เมื่อได้ยินเสียงเตือนทุกนาที",
      amrap: "ทำให้ได้มากที่สุดแล้วบันทึกแต่ละรอบก่อนหมดเวลา",
    },
    duration: "ระยะเวลา", overtime: "เกินเวลา", allowOvertime: "นับต่อหลังหมดเวลา",
    addRound: "เพิ่มรอบ", completedRounds: "รอบที่ทำได้",
  },
};
export type QuickCopy = typeof quickTranslations.en;
