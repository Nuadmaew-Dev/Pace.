import type { Language } from "./appearance";
import type { PhaseKind } from "./timing";

export type Copy = {
  phase: Record<PhaseKind, string>;
  units: { minute: string; minuteShort: string; second: string; secondShort: string };
  interval: string; stopwatch: string; timerMode: string; intervalTitle: string; stopwatchTitle: string;
  intervalHelp: string; advancedHelp: string; stopwatchHelp: string; remaining: string; elapsed: string;
  ready: string; running: string; paused: string; finished: string; checkTime: string; allStages: string;
  setDurations: string; round: string; rounds: string; stage: string; reset: string; resetTimer: string;
  start: string; pause: string; resume: string; restart: string; skip: string; lap: string; lapTimes: string;
  noLaps: string; sound: string; mute: string; unmute: string; fullscreen: string; exitFullscreen: string;
  progress: string; workoutSetup: string; intervalStyle: string; short: string; advanced: string; unlockSetup: string; presets: string;
  summary: string; total: string; next: string; workoutEnds: string; shortcuts: string; startPause: string;
  timeline: string; timelineHelp: string; addStage: string; moveUp: string; moveDown: string; removeStage: string;
  decrease: (name: string) => string; increase: (name: string) => string;
  stageName: (n: number) => string; stageType: (n: number) => string; stageTime: (n: number) => string;
  stageUp: (n: number) => string; stageDown: (n: number) => string; stageRemove: (n: number) => string;
  settings: string; appearance: string; theme: string; dark: string; light: string; language: string;
  accent: string; customColor: string; resetDefaults: string; confirmReset: string; resetNote: string;
  cancel: string; confirm: string; close: string; done: string;
};

export const translations: Record<Language, Copy> = {
  en: {
    phase: { prep: "Warm-up", work: "Work", rest: "Rest" },
    units: { minute: "minutes", minuteShort: "min", second: "seconds", secondShort: "sec" },
    interval: "Interval", stopwatch: "Stopwatch", timerMode: "Timing mode",
    intervalTitle: "Workout timer", stopwatchTitle: "Stopwatch",
    intervalHelp: "Set your work and rest intervals, then start your workout.",
    advancedHelp: "Build a timeline and set the duration of each stage.",
    stopwatchHelp: "Track elapsed time and record laps.",
    remaining: "Time remaining", elapsed: "Elapsed time", ready: "Ready", running: "Running", paused: "Paused",
    finished: "Finished", checkTime: "Check durations", allStages: "Workout complete", setDurations: "Set each stage duration",
    round: "Round", rounds: "Rounds", stage: "Stage", reset: "Reset", resetTimer: "Reset timer",
    start: "Start timer", pause: "Pause", resume: "Resume", restart: "Restart", skip: "Skip stage", lap: "Lap",
    lapTimes: "Lap times", noLaps: "Press Lap while the timer is running.", sound: "Sound", mute: "Mute", unmute: "Unmute",
    fullscreen: "Full screen", exitFullscreen: "Exit full screen", progress: "Stage progress",
    workoutSetup: "Workout setup", intervalStyle: "Interval style", short: "Short", advanced: "Advanced", unlockSetup: "Reset the timer to edit your workout.",
    presets: "Presets", summary: "Workout summary", total: "Total time", next: "Next stage", workoutEnds: "Workout ends",
    shortcuts: "Keyboard shortcuts", startPause: "Start / pause",
    timeline: "Workout timeline", timelineHelp: "Set minutes and seconds separately. Each stage needs at least 1 second.",
    addStage: "Add stage", moveUp: "Move up", moveDown: "Move down", removeStage: "Remove stage",
    decrease: (name) => `Decrease ${name}`, increase: (name) => `Increase ${name}`,
    stageName: (n) => `Stage ${n} name`, stageType: (n) => `Stage ${n} type`, stageTime: (n) => `Stage ${n} duration`,
    stageUp: (n) => `Move stage ${n} up`, stageDown: (n) => `Move stage ${n} down`, stageRemove: (n) => `Remove stage ${n}`,
    settings: "Settings", appearance: "Appearance and language", theme: "Theme", dark: "Dark", light: "Light",
    language: "Language", accent: "Accent color", customColor: "Choose custom color", resetDefaults: "Reset to default",
    confirmReset: "Reset app settings?", resetNote: "This restores the dark theme, purple accent, and English. Your workouts and sound setting stay as they are.",
    cancel: "Cancel", confirm: "Confirm reset", close: "Close settings", done: "Done",
  },
  th: {
    phase: { prep: "เตรียมตัว", work: "ออกแรง", rest: "พัก" },
    units: { minute: "นาที", minuteShort: "นาที", second: "วินาที", secondShort: "วิ" },
    interval: "อินเทอร์วัล", stopwatch: "สต็อปวอตช์", timerMode: "โหมดจับเวลา",
    intervalTitle: "ตัวจับเวลาออกกำลังกาย", stopwatchTitle: "นาฬิกาจับเวลา",
    intervalHelp: "ตั้งเวลาออกแรงและพัก แล้วเริ่มรอบฝึกของคุณ",
    advancedHelp: "จัดลำดับช่วงฝึกและกำหนดเวลาแยกแต่ละช่วง",
    stopwatchHelp: "จับเวลาต่อเนื่องและบันทึกเวลาแต่ละรอบ",
    remaining: "เวลาที่เหลือ", elapsed: "เวลาสะสม", ready: "พร้อมเริ่ม", running: "กำลังจับเวลา", paused: "หยุดชั่วคราว",
    finished: "เสร็จแล้ว", checkTime: "ตรวจสอบเวลา", allStages: "ครบทุกช่วง", setDurations: "ตั้งเวลาของแต่ละช่วง",
    round: "รอบ", rounds: "จำนวนรอบ", stage: "ช่วง", reset: "รีเซ็ต", resetTimer: "รีเซ็ตเวลา",
    start: "เริ่มจับเวลา", pause: "หยุดชั่วคราว", resume: "ทำต่อ", restart: "เริ่มใหม่", skip: "ข้ามช่วง", lap: "บันทึกรอบ",
    lapTimes: "เวลาต่อรอบ", noLaps: "กด “บันทึกรอบ” ระหว่างจับเวลา", sound: "เสียงเตือน", mute: "ปิดเสียงเตือน", unmute: "เปิดเสียงเตือน",
    fullscreen: "เต็มจอ", exitFullscreen: "ออกจากเต็มจอ", progress: "ความคืบหน้าของช่วง",
    workoutSetup: "ตั้งค่าการฝึก", intervalStyle: "รูปแบบอินเทอร์วัล", short: "แบบสั้น", advanced: "ขั้นสูง", unlockSetup: "รีเซ็ตเวลาเพื่อเปลี่ยนการตั้งค่า",
    presets: "โปรแกรมสำเร็จรูป", summary: "สรุปโปรแกรม", total: "เวลารวม", next: "ช่วงถัดไป", workoutEnds: "จบการฝึก",
    shortcuts: "ปุ่มลัด", startPause: "เริ่ม / หยุด",
    timeline: "ไทม์ไลน์การฝึก", timelineHelp: "ตั้งนาทีและวินาทีแยกกัน แต่ละช่วงอย่างน้อย 1 วินาที",
    addStage: "เพิ่มช่วง", moveUp: "เลื่อนขึ้น", moveDown: "เลื่อนลง", removeStage: "ลบช่วง",
    decrease: (name) => `ลด${name}`, increase: (name) => `เพิ่ม${name}`,
    stageName: (n) => `ชื่อช่วงที่ ${n}`, stageType: (n) => `ประเภทช่วงที่ ${n}`, stageTime: (n) => `เวลาช่วงที่ ${n}`,
    stageUp: (n) => `เลื่อนช่วงที่ ${n}ขึ้น`, stageDown: (n) => `เลื่อนช่วงที่ ${n}ลง`, stageRemove: (n) => `ลบช่วงที่ ${n}`,
    settings: "การตั้งค่า", appearance: "หน้าตาและภาษา", theme: "ธีม", dark: "มืด", light: "สว่าง",
    language: "ภาษา", accent: "สีธีม", customColor: "เลือกสีเอง", resetDefaults: "คืนค่าเริ่มต้น",
    confirmReset: "คืนค่าเริ่มต้นของแอปหรือไม่", resetNote: "แอปจะกลับไปใช้ธีมมืด สีม่วง และภาษาอังกฤษ โปรแกรมฝึกและการตั้งค่าเสียงจะอยู่เหมือนเดิม",
    cancel: "ยกเลิก", confirm: "ยืนยันคืนค่า", close: "ปิดการตั้งค่า", done: "เสร็จสิ้น",
  },
};
