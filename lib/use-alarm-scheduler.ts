import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useEffect, useEffectEvent, useState } from "react";
import { nextAlarmTime, type Alarm, type AlarmCopy } from "./alarms";

export type AlarmDeadline = { id: string; at: number; title: string; body: string };

export function useAlarmScheduler(ready: boolean, alarms: Alarm[], copy: AlarmCopy, notify: boolean, onDue: (alarm: AlarmDeadline) => void, onOpen: (id: string) => void) {
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState(false);
  const ring = useEffectEvent(onDue);
  const open = useEffectEvent(onOpen);

  useEffect(() => {
    if (!ready) return;
    if (!isTauri()) {
      setConnected(true);
      return;
    }
    let closed = false;
    const remove: (() => void)[] = [];
    async function subscribe() {
      try {
        remove.push(await listen<AlarmDeadline>("alarm-due", ({ payload }) => ring(payload)));
        if (!closed) remove.push(await listen<string>("alarm-open", ({ payload }) => open(payload)));
        if (closed) remove.splice(0).forEach((unlisten) => unlisten());
        else setConnected(true);
      } catch {
        if (!closed) setError(true);
      }
    }
    void subscribe();
    return () => { closed = true; remove.splice(0).forEach((unlisten) => unlisten()); };
  }, [ready]);

  useEffect(() => {
    if (ready && isTauri()) {
      void invoke("set_alarm_notifications", { allowed: notify }).catch(() => {});
    }
  }, [notify, ready]);

  useEffect(() => {
    if (!connected) return;
    const now = Date.now();
    const schedule = alarms.flatMap((alarm): AlarmDeadline[] => {
      const at = nextAlarmTime(alarm, now);
      return at === null ? [] : [{ id: alarm.id, at, title: alarm.title || copy.unnamed, body: copy.notificationBody }];
    });
    if (isTauri()) {
      let cancelled = false;
      void invoke("sync_alarms", { alarms: schedule }).then(() => {
        if (!cancelled) setError(false);
      }).catch(() => { if (!cancelled) setError(true); });
      return () => { cancelled = true; };
    }
    const timer = window.setInterval(() => {
      const time = Date.now();
      for (let index = schedule.length - 1; index >= 0; index--) {
        if (schedule[index].at <= time) ring(schedule.splice(index, 1)[0]);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [alarms, connected, copy]);

  return error;
}
