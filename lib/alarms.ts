export const maxAlarms = 100;
export const snoozeMilliseconds = 5 * 60_000;
export const weekdays = [1, 2, 3, 4, 5, 6, 0];

export type Alarm = {
  id: string;
  title: string;
  time: string;
  date: string;
  days: number[];
  enabled: boolean;
  workoutId: string;
  snoozeAt?: number;
  lastFired?: number;
};

export function calendarDate(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
}

export function newAlarm(now = new Date()): Alarm {
  const next = new Date(now.getTime() + 5 * 60_000);
  return {
    id: "", title: "", time: `${String(next.getHours()).padStart(2, "0")}:${String(next.getMinutes()).padStart(2, "0")}`,
    date: calendarDate(next), days: [], enabled: true, workoutId: "",
  };
}

const goodTime = /^([01]\d|2[0-3]):[0-5]\d$/;
const goodDate = /^\d{4}-\d{2}-\d{2}$/;

export function normalizeAlarms(value: unknown): Alarm[] {
  if (!Array.isArray(value)) return [];
  const ids = new Set<string>();
  return value.slice(0, maxAlarms).flatMap((input: Partial<Alarm> | null) => {
    if (!input || typeof input.id !== "string" || !/^[\w-]{1,64}$/.test(input.id) || ids.has(input.id)
      || typeof input.time !== "string" || !goodTime.test(input.time)
      || typeof input.date !== "string" || !goodDate.test(input.date)) return [];
    ids.add(input.id);
    return [{
      id: input.id, time: input.time, date: input.date,
      title: typeof input.title === "string" ? input.title.trim().slice(0, 70) : "",
      days: Array.isArray(input.days) ? weekdays.filter((day) => input.days?.includes(day)) : [],
      enabled: input.enabled === true, workoutId: typeof input.workoutId === "string" ? input.workoutId : "",
      snoozeAt: Number.isSafeInteger(input.snoozeAt) ? input.snoozeAt : undefined,
      lastFired: Number.isSafeInteger(input.lastFired) ? input.lastFired : undefined,
    }];
  });
}

export function nextAlarmTime(alarm: Alarm, after: number): number | null {
  if (!alarm.enabled || !goodTime.test(alarm.time)) return null;
  const cutoff = Math.max(after, alarm.lastFired ?? 0);
  if (alarm.snoozeAt && alarm.snoozeAt > cutoff) return alarm.snoozeAt;
  const [hour, minute] = alarm.time.split(":").map(Number);
  if (!alarm.days.length) {
    if (alarm.lastFired || !goodDate.test(alarm.date)) return null;
    const [year, month, day] = alarm.date.split("-").map(Number);
    const date = new Date(year, month - 1, day, hour, minute);
    return calendarDate(date) === alarm.date && date.getTime() > cutoff ? date.getTime() : null;
  }
  const base = new Date(cutoff);
  for (let offset = 0; offset <= 7; offset++) {
    const date = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset, hour, minute);
    if (alarm.days.includes(date.getDay()) && date.getTime() > cutoff) return date.getTime();
  }
  return null;
}

export function formatAlarmCountdown(remainingMs: number) {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const days = Math.floor(totalSeconds / 86_400);
  const parts = [Math.floor(totalSeconds / 3600) % 24, Math.floor(totalSeconds / 60) % 60, totalSeconds % 60];
  return { days, time: parts.map((part) => String(part).padStart(2, "0")).join(":") };
}

const en = {
  title: "Alarms", intro: "Schedule a workout reminder for a date or repeat it on selected days.",
  add: "New alarm", edit: "Edit alarm", save: "Save alarm", label: "Alarm name", unnamed: "Workout reminder",
  time: "Local time", date: "Date", repeat: "Repeat on", once: "One time", weekly: "Weekly",
  workout: "Saved workout", none: "No workout", noAlarms: "No alarms scheduled.",
  disabled: "Off", elapsed: "Ended", future: "Choose a future date and time.", chooseDays: "Choose at least one day.",
  snooze: "Snooze 5 min", dismiss: "Dismiss", openWorkout: "Open workout", reminder: "Workout reminder",
  notificationBody: "Open Pace to manage this reminder.", keepOpen: "Keep Pace open to receive reminders. Install Pace for Windows notifications.",
  error: "Couldn’t schedule reminders. Restart Pace to try again.", remove: "Delete alarm?",
  removeNote: "This removes the alarm and any scheduled reminders for it.",
  timerLocked: "Finish or reset your timer before opening a workout.",
  nextAlarm: "Next alarm", noUpcoming: "No upcoming alarms", days: (days: number) => days === 1 ? "1 day" : `${days} days`,
};
export type AlarmCopy = typeof en;
export const alarmTranslations = {
  en,
  th: {
    title: "การเตือน", intro: "ตั้งเตือนให้เริ่มฝึกตามวันและเวลา หรือเลือกวันให้เตือนซ้ำ",
    add: "เพิ่มการเตือน", edit: "แก้ไขการเตือน", save: "บันทึกการเตือน", label: "ชื่อการเตือน", unnamed: "เตือนออกกำลังกาย",
    time: "เวลาท้องถิ่น", date: "วันที่", repeat: "เตือนซ้ำในวัน", once: "ครั้งเดียว", weekly: "ทุกสัปดาห์",
    workout: "โปรแกรมฝึกที่บันทึกไว้", none: "ไม่ผูกกับโปรแกรมฝึก", noAlarms: "ยังไม่มีการเตือน",
    disabled: "ปิดอยู่", elapsed: "ผ่านไปแล้ว", future: "เลือกวันและเวลาในอนาคต", chooseDays: "เลือกอย่างน้อยหนึ่งวัน",
    snooze: "เลื่อน 5 นาที", dismiss: "ปิดการเตือน", openWorkout: "เปิดโปรแกรมฝึก", reminder: "เตือนออกกำลังกาย",
    notificationBody: "เปิด Pace เพื่อจัดการการเตือน", keepOpen: "เปิด Pace ค้างไว้เพื่อรับการเตือน ติดตั้ง Pace เพื่อรับแจ้งเตือนของ Windows",
    error: "ตั้งการเตือนไม่สำเร็จ ลองปิดและเปิด Pace ใหม่", remove: "ลบการเตือนนี้หรือไม่",
    removeNote: "รายการนี้และการเตือนที่ตั้งไว้จะถูกลบ",
    timerLocked: "จบหรือรีเซ็ตตัวจับเวลาก่อนเปิดโปรแกรมฝึก",
    nextAlarm: "การเตือนถัดไป", noUpcoming: "ไม่มีการเตือนที่กำลังจะถึง", days: (days: number) => `${days} วัน`,
  },
};
