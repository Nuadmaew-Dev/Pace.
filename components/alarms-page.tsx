import { Bell, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { CountingClock } from "@/components/counting-clock";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { formatAlarmCountdown, maxAlarms, newAlarm, nextAlarmTime, weekdays, type Alarm, type AlarmCopy } from "@/lib/alarms";
import type { Copy } from "@/lib/copy";
import type { Display } from "@/lib/device-preferences";
import type { SavedWorkout } from "@/lib/workout-library";

export function AlarmsPage({ alarms, workouts, copy, words, locale, animation, onSave, onDelete, onToggle }: {
  alarms: Alarm[]; workouts: SavedWorkout[]; copy: Copy; words: AlarmCopy; locale: string; animation: Display["animation"];
  onSave: (alarm: Alarm) => void; onDelete: (id: string) => void; onToggle: (id: string, enabled: boolean) => void;
}) {
  const [draft, setDraft] = useState<Alarm | null>(null);
  const [repeat, setRepeat] = useState(false);
  const id = useId();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const weekday = useMemo(() => new Intl.DateTimeFormat(locale, { weekday: "short" }), [locale]);
  const dateTime = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }), [locale]);
  const scheduledAlarms = useMemo(() => alarms.map((alarm) => ({ alarm, at: nextAlarmTime(alarm, now) })), [alarms, now]);
  const first = scheduledAlarms.reduce<{ alarm: Alarm; at: number } | null>((nearest, { alarm, at }) => (
    at !== null && (nearest === null || at < nearest.at) ? { alarm, at } : nearest
  ), null);
  const closest = first ? formatAlarmCountdown(first.at - now) : null;
  const next = draft && nextAlarmTime({ ...draft, enabled: true, lastFired: undefined, snoozeAt: undefined }, now);
  const invalid = repeat && !draft?.days.length ? words.chooseDays : !next ? words.future : "";

  function edit(alarm: Alarm) {
    setDraft(alarm);
    setRepeat(Boolean(alarm.days.length));
  }

  return (
    <>
      <section className="timer-card alarm-clock" aria-labelledby={`${id}-heading`}>
        <div className="timer-top">
          <h1 id={`${id}-heading`} className="timer-mode"><Bell size={16} />{words.title}</h1>
          <Button variant="outline" disabled={alarms.length >= maxAlarms} onClick={() => edit(newAlarm())}><Plus />{words.add}</Button>
        </div>
        <div className="timer-readout">
          {first && closest ? <>
            <div className="phase-pill"><span>{words.nextAlarm} · {first.alarm.title || words.unnamed}</span></div>
            <CountingClock time={closest.time} countsDown animation={animation} />
            <p className="alarm-meta">{closest.days > 0 && `${words.days(closest.days)} · `}{dateTime.format(first.at)}</p>
          </> : <>
            <p className="alarm-empty-clock">{words.noUpcoming}</p>
            <p className="alarm-meta">{words.intro}</p>
          </>}
        </div>
      </section>
      <div className="alarm-layout">
        <section className="feature-panel alarm-panel" aria-label={words.title}>
          <p className="alarm-meta">{words.keepOpen}</p>
          {alarms.length ? <ul className="feature-list">
            {scheduledAlarms.map(({ alarm, at: schedule }) => {
              const name = alarm.title || words.unnamed;
              const canEnable = Boolean(nextAlarmTime({ ...alarm, enabled: true }, now));
              const remaining = schedule === null ? null : formatAlarmCountdown(schedule - now);
              return (
                <li className="alarm-row" key={alarm.id}>
                  <div><strong>{alarm.time}</strong><span>{name}</span><small>{schedule ? dateTime.format(schedule) : canEnable ? words.disabled : words.elapsed}</small></div>
                  {remaining && <span className="alarm-countdown" role="timer">{remaining.days > 0 && `${words.days(remaining.days)} · `}{remaining.time}</span>}
                  <Switch aria-label={name} checked={alarm.enabled} disabled={!alarm.enabled && !canEnable} onCheckedChange={(enabled) => onToggle(alarm.id, enabled)} />
                  <Button variant="ghost" size="icon" aria-label={`${words.edit} · ${name}`} onClick={() => edit(alarm)}><Pencil /></Button>
                  <ConfirmAction title={words.remove} description={words.removeNote} cancel={copy.cancel} confirm={copy.remove}
                    trigger={<Button variant="ghost" size="icon" aria-label={`${copy.remove} · ${name}`}><Trash2 /></Button>}
                    onConfirm={() => { onDelete(alarm.id); if (draft?.id === alarm.id) setDraft(null); }} />
                </li>
              );
            })}
          </ul> : <p className="feature-empty">{words.noAlarms}</p>}
        </section>
        {draft && <form className="feature-panel alarm-panel alarm-editor" onSubmit={(event) => {
          event.preventDefault();
          if (invalid || !nextAlarmTime({ ...draft, enabled: true, lastFired: undefined, snoozeAt: undefined }, Date.now())) return;
          onSave({ ...draft, id: draft.id || crypto.randomUUID(), title: draft.title.trim(), snoozeAt: undefined, lastFired: undefined });
          setDraft(null);
        }}>
          <h2>{draft.id ? words.edit : words.add}</h2>
          <Label htmlFor={`${id}-name`}>{words.label}</Label>
          <Input id={`${id}-name`} className="feature-input" value={draft.title} maxLength={70} placeholder={words.unnamed} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
          <div className="alarm-fields">
            <div><Label htmlFor={`${id}-time`}>{words.time}</Label><Input id={`${id}-time`} type="time" className="feature-input" required value={draft.time} onChange={(event) => setDraft({ ...draft, time: event.target.value })} /></div>
            {!repeat && <div><Label htmlFor={`${id}-date`}>{words.date}</Label><Input id={`${id}-date`} type="date" className="feature-input" required value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} /></div>}
          </div>
          <div className="mode-switch" role="group" aria-label={words.repeat}>
            <Button type="button" variant="ghost" aria-pressed={!repeat} onClick={() => { setRepeat(false); setDraft({ ...draft, days: [] }); }}>{words.once}</Button>
            <Button type="button" variant="ghost" aria-pressed={repeat} onClick={() => setRepeat(true)}>{words.weekly}</Button>
          </div>
          {repeat && <div className="alarm-week" role="group" aria-label={words.repeat}>
            {weekdays.map((day) => <Button type="button" key={day} variant="outline" aria-pressed={draft.days.includes(day)}
              onClick={() => setDraft({ ...draft, days: draft.days.includes(day) ? draft.days.filter((value) => value !== day) : [...draft.days, day] })}>
              {weekday.format(new Date(2024, 0, 7 + day))}
            </Button>)}
          </div>}
          <Label htmlFor={`${id}-workout`}>{words.workout}</Label>
          <Select value={workouts.some(({ id }) => id === draft.workoutId) ? draft.workoutId : "none"} onValueChange={(workoutId) => setDraft({ ...draft, workoutId: workoutId === "none" ? "" : workoutId })}>
            <SelectTrigger id={`${id}-workout`}><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="none">{words.none}</SelectItem>{workouts.map((workout) => <SelectItem key={workout.id} value={workout.id}>{workout.name}</SelectItem>)}</SelectContent>
          </Select>
          {invalid && <p className="alarm-meta">{invalid}</p>}
          <div className="feature-actions"><Button type="button" variant="ghost" onClick={() => setDraft(null)}>{copy.cancel}</Button><Button type="submit" disabled={Boolean(invalid)}><Bell />{words.save}</Button></div>
        </form>}
      </div>
    </>
  );
}
