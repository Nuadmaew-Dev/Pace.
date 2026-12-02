import type { Language } from "./appearance";
import type { PhaseKind } from "./timing";

export type Copy = {
  phase: Record<PhaseKind, string>;
  units: { minute: string; minuteShort: string; second: string; secondShort: string };
  interval: string; stopwatch: string; timerMode: string; intervalTitle: string; stopwatchTitle: string;
  intervalHelp: string; advancedHelp: string; stopwatchHelp: string; remaining: string; elapsed: string;
  ready: string; running: string; paused: string; finished: string; checkTime: string; allStages: string;
  setDurations: string; round: string; rounds: string; stage: string; overallStage: string; reset: string; resetTimer: string;
  start: string; pause: string; resume: string; restart: string; skip: string; lap: string; lapTimes: string;
  noLaps: string; sound: string; mute: string; unmute: string; fullscreen: string; exitFullscreen: string;
  progress: string; setupTime: string; closeSetup: string; intervalStyle: string; short: string; advanced: string; unlockSetup: string; presets: string;
  summary: string; total: string; overallRemaining: string; next: string; workoutEnds: string; shortcuts: string; startPause: string;
  timeline: string; timelineHelp: string; addStage: string; moveUp: string; moveDown: string; removeStage: string;
  decrease: (name: string) => string; increase: (name: string) => string;
  stageName: (n: number | string) => string; stageType: (n: number | string) => string; stageTime: (n: number | string) => string;
  stageUp: (n: number | string) => string; stageDown: (n: number | string) => string; stageRemove: (n: number | string) => string;
  duplicate: string; duplicateStage: (n: number | string) => string; duplicateGroup: (n: number | string) => string;
  settings: string; appearance: string; theme: string; dark: string; light: string; language: string;
  accent: string; customColor: string; resetDefaults: string; confirmReset: string; resetNote: string;
  cancel: string; confirm: string; close: string; done: string;
  addGroup: string; repeatGroup: string; repeats: string; groupStage: string;
  library: string; libraryHint: string; name: string; saveCurrent: string; noWorkouts: string; duplicateWorkout: string;
  load: string; remove: string; deleteWorkout: string; deleteWorkoutNote: string; libraryLocked: string;
  display: string; audio: string; displayPreview: string; layout: string; full: string; focus: string; compact: string;
  milliseconds: string; colorProgress: string; roundCounter: string; nextStage: string; keepAwake: string;
  digits: string; auto: string; manual: string; animation: string; scroll: string; flip: string; none: string;
  resetDisplay: string; confirmDisplay: string; displayResetNote: string;
  classic: string; soft: string; bright: string; silent: string; tone: string; volume: string; previewSound: string;
  custom: string; wave: string; sine: string; triangle: string; square: string;
  customCue: { frequency: string; duration: string; repeats: string };
  storageFailed: string;
  updates: {
    tab: string; currentVersion: string; check: string; install: string; loading: string; checking: string;
    current: string; available: (version: string) => string; unconfigured: string; error: string; installError: string;
    installing: string; timerActive: string; restartNote: string;
  };
  importJson: string; exportJson: string; exportWorkout: (name: string) => string;
  importedWorkouts: (count: number) => string; invalidTemplate: string; templateTooLarge: string; exportTooLarge: string; exportFailed: string; exportSaved: string;
  dragStage: (n: number | string) => string; dragGroup: (n: number | string) => string; sortInstructions: string;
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
    round: "Round", rounds: "Rounds", stage: "Stage", overallStage: "Overall stage", reset: "Reset", resetTimer: "Reset timer",
    start: "Start timer", pause: "Pause", resume: "Resume", restart: "Restart", skip: "Skip stage", lap: "Lap",
    lapTimes: "Lap times", noLaps: "Press Lap while the timer is running.", sound: "Sound", mute: "Mute", unmute: "Unmute",
    fullscreen: "Full screen", exitFullscreen: "Exit full screen", progress: "Stage progress",
    setupTime: "Setup time", closeSetup: "Close time setup", intervalStyle: "Interval style", short: "Short", advanced: "Advanced", unlockSetup: "Reset the timer to edit your workout.",
    presets: "Presets", summary: "Workout summary", total: "Total time", overallRemaining: "Overall remaining", next: "Next stage", workoutEnds: "Workout ends",
    shortcuts: "Keyboard shortcuts", startPause: "Start / pause",
    timeline: "Workout timeline", timelineHelp: "Set minutes and seconds separately. Each stage needs at least 1 second.",
    addStage: "Add stage", moveUp: "Move up", moveDown: "Move down", removeStage: "Remove stage",
    decrease: (name) => `Decrease ${name}`, increase: (name) => `Increase ${name}`,
    stageName: (n) => `Stage ${n} name`, stageType: (n) => `Stage ${n} type`, stageTime: (n) => `Stage ${n} duration`,
    stageUp: (n) => `Move stage ${n} up`, stageDown: (n) => `Move stage ${n} down`, stageRemove: (n) => `Remove stage ${n}`,
    duplicate: "Duplicate", duplicateStage: (n) => `Duplicate stage ${n}`, duplicateGroup: (n) => `Duplicate group ${n}`,
    settings: "Settings", appearance: "Appearance and language", theme: "Theme", dark: "Dark", light: "Light",
    language: "Language", accent: "Accent color", customColor: "Choose custom color", resetDefaults: "Reset to default",
    confirmReset: "Reset app settings?", resetNote: "This restores the dark theme, purple accent, and English. Your workouts and sound setting stay as they are.",
    cancel: "Cancel", confirm: "Confirm reset", close: "Close settings", done: "Done",
    addGroup: "Add repeat group", repeatGroup: "Repeat group", repeats: "Repeats", groupStage: "Add stage to group",
    library: "Saved workouts", libraryHint: "Save the current workout under a name, or load a saved one.",
    name: "Workout name", saveCurrent: "Save workout", noWorkouts: "Your saved workouts will appear here.", duplicateWorkout: "A saved workout already uses that name.",
    load: "Load", remove: "Delete", deleteWorkout: "Delete this workout?", deleteWorkoutNote: "The saved copy will be removed from your library.",
    libraryLocked: "Reset the timer to load another workout.",
    display: "Display", audio: "Sound", displayPreview: "Display preview", layout: "Layout",
    full: "Full", focus: "Focus", compact: "Compact", milliseconds: "Milliseconds", colorProgress: "Progress bar", roundCounter: "Round counter",
    nextStage: "Next stage", keepAwake: "Keep screen awake while timing",
    digits: "Digit size", auto: "Auto", manual: "Manual", animation: "Digit animation", scroll: "Scroll", flip: "Flip", none: "Off",
    resetDisplay: "Reset display", confirmDisplay: "Reset display settings?", displayResetNote: "Restore the default layout, digits, and visible elements.",
    classic: "Classic", soft: "Soft", bright: "Bright", silent: "Silent", tone: "Tone", volume: "Volume", previewSound: "Preview sound",
    custom: "Custom", wave: "Waveform", sine: "Sine", triangle: "Triangle", square: "Square",
    customCue: { frequency: "Pitch", duration: "Beep length", repeats: "Beeps" },
    storageFailed: "Nuadmaew Pace could not save your changes on this device. Keep the app open to retain them for this session.",
    updates: {
      tab: "Updates", currentVersion: "Installed version", check: "Check for updates", install: "Download and install",
      loading: "Checking update settings…", checking: "Looking for a newer release…", current: "You’re up to date.",
      available: (version) => `Version ${version} is available.`,
      unconfigured: "Updates are available in builds published through GitHub Releases.",
      error: "Couldn’t check for updates. Try again in a moment.", installError: "The update couldn’t be verified or installed. Try again.",
      installing: "Downloading and installing…", timerActive: "Finish or reset your active timer before installing.",
      restartNote: "The app will restart after installation.",
    },
    importJson: "Import JSON", exportJson: "Export all as JSON", exportWorkout: (name) => `Export ${name}`,
    importedWorkouts: (count) => `Imported ${count} ${count === 1 ? "workout" : "workouts"}.`,
    invalidTemplate: "This file is not a supported workout template.", templateTooLarge: "Workout template files must be under 2 MB.",
    exportTooLarge: "This template is too large to export. Export workouts individually.",
    exportFailed: "Could not save the export. Try saving to another folder.", exportSaved: "Workout export saved.",
    dragStage: (n) => `Drag stage ${n} to reorder`, dragGroup: (n) => `Drag group ${n} to reorder`,
    sortInstructions: "Press Space to pick up the item. Use the arrow keys to move it, Space to drop it, or Escape to cancel.",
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
    round: "รอบ", rounds: "จำนวนรอบ", stage: "ช่วง", overallStage: "ช่วงย่อยรวม", reset: "รีเซ็ต", resetTimer: "รีเซ็ตเวลา",
    start: "เริ่มจับเวลา", pause: "หยุดชั่วคราว", resume: "ทำต่อ", restart: "เริ่มใหม่", skip: "ข้ามช่วง", lap: "บันทึกรอบ",
    lapTimes: "เวลาต่อรอบ", noLaps: "กด “บันทึกรอบ” ระหว่างจับเวลา", sound: "เสียงเตือน", mute: "ปิดเสียงเตือน", unmute: "เปิดเสียงเตือน",
    fullscreen: "เต็มจอ", exitFullscreen: "ออกจากเต็มจอ", progress: "ความคืบหน้าของช่วง",
    setupTime: "ตั้งเวลา", closeSetup: "ปิดแผงตั้งเวลา", intervalStyle: "รูปแบบอินเทอร์วัล", short: "แบบสั้น", advanced: "ขั้นสูง", unlockSetup: "รีเซ็ตเวลาเพื่อเปลี่ยนการตั้งค่า",
    presets: "โปรแกรมสำเร็จรูป", summary: "สรุปโปรแกรม", total: "เวลารวม", overallRemaining: "เวลารวมที่เหลือ", next: "ช่วงถัดไป", workoutEnds: "จบการฝึก",
    shortcuts: "ปุ่มลัด", startPause: "เริ่ม / หยุด",
    timeline: "ไทม์ไลน์การฝึก", timelineHelp: "ตั้งนาทีและวินาทีแยกกัน แต่ละช่วงอย่างน้อย 1 วินาที",
    addStage: "เพิ่มช่วง", moveUp: "เลื่อนขึ้น", moveDown: "เลื่อนลง", removeStage: "ลบช่วง",
    decrease: (name) => `ลด${name}`, increase: (name) => `เพิ่ม${name}`,
    stageName: (n) => `ชื่อช่วงที่ ${n}`, stageType: (n) => `ประเภทช่วงที่ ${n}`, stageTime: (n) => `เวลาช่วงที่ ${n}`,
    stageUp: (n) => `เลื่อนช่วงที่ ${n}ขึ้น`, stageDown: (n) => `เลื่อนช่วงที่ ${n}ลง`, stageRemove: (n) => `ลบช่วงที่ ${n}`,
    duplicate: "ทำสำเนา", duplicateStage: (n) => `ทำสำเนาช่วงที่ ${n}`, duplicateGroup: (n) => `ทำสำเนากลุ่มที่ ${n}`,
    settings: "การตั้งค่า", appearance: "หน้าตาและภาษา", theme: "ธีม", dark: "มืด", light: "สว่าง",
    language: "ภาษา", accent: "สีธีม", customColor: "เลือกสีเอง", resetDefaults: "คืนค่าเริ่มต้น",
    confirmReset: "คืนค่าเริ่มต้นของแอปหรือไม่", resetNote: "แอปจะกลับไปใช้ธีมมืด สีม่วง และภาษาอังกฤษ โปรแกรมฝึกและการตั้งค่าเสียงจะอยู่เหมือนเดิม",
    cancel: "ยกเลิก", confirm: "ยืนยันคืนค่า", close: "ปิดการตั้งค่า", done: "เสร็จสิ้น",
    addGroup: "เพิ่มกลุ่มทำซ้ำ", repeatGroup: "กลุ่มทำซ้ำ", repeats: "จำนวนครั้ง", groupStage: "เพิ่มช่วงในกลุ่ม",
    library: "โปรแกรมที่บันทึกไว้", libraryHint: "ตั้งชื่อเพื่อบันทึกโปรแกรมปัจจุบัน หรือเลือกโหลดโปรแกรมที่บันทึกไว้",
    name: "ชื่อโปรแกรม", saveCurrent: "บันทึกโปรแกรม", noWorkouts: "โปรแกรมที่บันทึกจะแสดงตรงนี้", duplicateWorkout: "มีโปรแกรมที่ใช้ชื่อนี้แล้ว",
    load: "โหลด", remove: "ลบ", deleteWorkout: "ลบโปรแกรมนี้หรือไม่", deleteWorkoutNote: "สำเนาที่บันทึกไว้จะถูกลบออกจากรายการ",
    libraryLocked: "รีเซ็ตเวลาก่อนโหลดโปรแกรมอื่น",
    display: "หน้าปัด", audio: "เสียงเตือน", displayPreview: "ตัวอย่างหน้าปัด", layout: "เลย์เอาต์",
    full: "ครบ", focus: "โฟกัส", compact: "กะทัดรัด", milliseconds: "มิลลิวินาที", colorProgress: "แถบความคืบหน้า",
    roundCounter: "จำนวนรอบ", nextStage: "ช่วงถัดไป", keepAwake: "เปิดจอค้างระหว่างจับเวลา",
    digits: "ขนาดตัวเลข", auto: "อัตโนมัติ", manual: "ปรับเอง", animation: "แอนิเมชันตัวเลข", scroll: "เลื่อน", flip: "พลิก", none: "ปิด",
    resetDisplay: "คืนค่าหน้าปัด", confirmDisplay: "คืนค่าหน้าปัดหรือไม่", displayResetNote: "คืนค่าเลย์เอาต์ ตัวเลข และองค์ประกอบที่แสดงเป็นค่าเริ่มต้น",
    classic: "ดั้งเดิม", soft: "นุ่ม", bright: "ใส", silent: "ปิดเสียง", tone: "เสียง", volume: "ระดับเสียง", previewSound: "ฟังตัวอย่างเสียง",
    custom: "ปรับเอง", wave: "รูปคลื่น", sine: "ไซน์", triangle: "สามเหลี่ยม", square: "สี่เหลี่ยม",
    customCue: { frequency: "เสียงสูง–ต่ำ", duration: "ความยาวต่อครั้ง", repeats: "จำนวนเสียงเตือน" },
    storageFailed: "Nuadmaew Pace บันทึกการเปลี่ยนแปลงลงเครื่องไม่ได้ เปิดแอปไว้เพื่อใช้ค่าที่ตั้งไว้ในครั้งนี้",
    updates: {
      tab: "อัปเดต", currentVersion: "เวอร์ชันที่ติดตั้ง", check: "ตรวจสอบอัปเดต", install: "ดาวน์โหลดและติดตั้ง",
      loading: "กำลังอ่านการตั้งค่าอัปเดต…", checking: "กำลังค้นหาเวอร์ชันใหม่…", current: "คุณใช้เวอร์ชันล่าสุดแล้ว",
      available: (version) => `เวอร์ชัน ${version} พร้อมให้อัปเดต`,
      unconfigured: "ระบบอัปเดตใช้ได้ในรุ่นที่เผยแพร่ผ่าน GitHub Releases",
      error: "ตรวจสอบอัปเดตไม่สำเร็จ ลองอีกครั้งในภายหลัง", installError: "ตรวจสอบหรือติดตั้งอัปเดตไม่สำเร็จ ลองอีกครั้ง",
      installing: "กำลังดาวน์โหลดและติดตั้ง…", timerActive: "จบการจับเวลาหรือรีเซ็ตตัวจับเวลาก่อนติดตั้ง",
      restartNote: "แอปจะเปิดใหม่หลังติดตั้ง",
    },
    importJson: "นำเข้า JSON", exportJson: "ส่งออกทั้งหมดเป็น JSON", exportWorkout: (name) => `ส่งออก ${name}`,
    importedWorkouts: (count) => `นำเข้าแล้ว ${count} โปรแกรม`, invalidTemplate: "ไฟล์นี้ไม่ใช่เทมเพลตโปรแกรมฝึกที่รองรับ",
    templateTooLarge: "ไฟล์เทมเพลตต้องมีขนาดไม่เกิน 2 MB", exportTooLarge: "เทมเพลตมีขนาดใหญ่เกินไป ลองส่งออกทีละโปรแกรม",
    exportFailed: "บันทึกไฟล์ส่งออกไม่ได้ ลองเลือกโฟลเดอร์อื่น", exportSaved: "บันทึกไฟล์โปรแกรมฝึกแล้ว",
    dragStage: (n) => `ลากเพื่อจัดลำดับช่วงที่ ${n}`, dragGroup: (n) => `ลากเพื่อจัดลำดับกลุ่มที่ ${n}`,
    sortInstructions: "กด Space เพื่อหยิบรายการ ใช้ปุ่มลูกศรย้ายตำแหน่ง กด Space เพื่อวาง หรือ Escape เพื่อยกเลิก",
  },
};
