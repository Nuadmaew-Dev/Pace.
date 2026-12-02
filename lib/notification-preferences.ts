export type NotificationPreference = "ask" | "allowed" | "denied";

export function normalizeNotificationPreference(value: unknown): NotificationPreference {
  return value === "allowed" || value === "denied" ? value : "ask";
}

const en = {
  tab: "Notifications",
  prompt: "Allow Windows notifications for your alarms?",
  description: "Pace can notify you when an alarm is due, even while the window is minimized.",
  allow: "Allow notifications", later: "Not now", off: "Turn off notifications",
  requestAgain: "Request notifications again", openWindows: "Open Windows notification settings",
  ask: "Permission has not been requested.", denied: "Notifications are off in Pace.",
  allowed: "Windows notifications are enabled.",
  blocked: "Windows has blocked notifications. Turn on notifications for Nuadmaew Pace in Windows settings.",
  unavailable: "Use the Windows installer to enable desktop notifications.",
  unknown: "Notifications are allowed in Pace. Check Windows settings to confirm system permission.",
  checking: "Checking Windows notification settings…",
  failed: "Couldn’t open Windows notification settings. Open Settings → System → Notifications in Windows.",
  checkFailed: "Couldn’t read Windows notification settings. Try requesting notifications again.",
  local: "Alarms and reminders inside Pace still work.",
};

export type NotificationCopy = typeof en;
export const notificationTranslations = {
  en,
  th: {
    tab: "แจ้งเตือน",
    prompt: "อนุญาตให้ Pace ส่งแจ้งเตือน Windows สำหรับ Alarm ไหม",
    description: "Pace แจ้งได้เมื่อถึงเวลาเตือน แม้จะย่อหน้าต่างอยู่",
    allow: "อนุญาตแจ้งเตือน", later: "ไว้ทีหลัง", off: "ปิดแจ้งเตือน",
    requestAgain: "ขออนุญาตแจ้งเตือนอีกครั้ง", openWindows: "เปิดการตั้งค่าแจ้งเตือนของ Windows",
    ask: "ยังไม่ได้ขออนุญาตแจ้งเตือน", denied: "ปิดแจ้งเตือนไว้ใน Pace",
    allowed: "เปิดแจ้งเตือน Windows แล้ว",
    blocked: "Windows ปิดแจ้งเตือนไว้ ให้เปิดแจ้งเตือนของ Nuadmaew Pace ในการตั้งค่า Windows",
    unavailable: "ใช้ตัวติดตั้ง Windows เพื่อเปิดใช้การแจ้งเตือนบนเดสก์ท็อป",
    unknown: "อนุญาตแจ้งเตือนใน Pace แล้ว ตรวจสิทธิ์ของระบบได้ในการตั้งค่า Windows",
    checking: "กำลังตรวจการตั้งค่าแจ้งเตือนของ Windows…",
    failed: "เปิดการตั้งค่าไม่ได้ ให้เปิด Settings → System → Notifications ใน Windows",
    checkFailed: "ตรวจการตั้งค่าแจ้งเตือนไม่สำเร็จ ลองขออนุญาตใหม่อีกครั้ง",
    local: "ตัวจับเวลาและการเตือนใน Pace ยังทำงานตามเดิม",
  },
};
