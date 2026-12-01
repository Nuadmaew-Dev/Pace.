"use client";

import {
  Activity, ArrowRight, AudioLines, CircleCheck, Dumbbell, Flag, Hourglass, Layers3,
  Maximize, Minimize, Minus, Pause, Play, Plus, RotateCcw, Settings2, SkipForward,
  Timer, Volume2, VolumeX, Watch, Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { CountingClock } from "@/components/counting-clock";
import { CountingDuration } from "@/components/counting-duration";
import { TimelineEditor } from "@/components/timeline-editor";
import { Button } from "@/components/ui/button";
import { DurationInput } from "@/components/ui/duration-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { version } from "@/package.json";
import {
  boundedSetting, defaultTimeline, elapsedAt, emptyClock, formatTime, limits, makePlan,
  makeTimelinePlan, normalizeSettings, normalizeTimeline, phaseLabels, presets,
  type IntervalStyle, type PhaseKind, type Settings, type TimelineRow,
} from "@/lib/timing";

const storageKey = "pace.preferences";
const phaseIcons = { prep: Hourglass, work: Zap, rest: Timer };
const emptyPlan = { phases: [], total: 0 };
type Preferences = { settings: Settings; sound: boolean; intervalStyle: IntervalStyle; timeline: TimelineRow[] };
const fields = [
  { key: "prep", label: phaseLabels.prep, icon: Hourglass, step: 5, unit: "วิ" },
  { key: "work", label: phaseLabels.work, icon: Zap, step: 5, unit: "วิ" },
  { key: "rest", label: phaseLabels.rest, icon: Timer, step: 5, unit: "วิ" },
  { key: "rounds", label: "จำนวนรอบ", icon: Layers3, step: 1, unit: "รอบ" },
] as const;

function savePreferences(preferences: Preferences) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(preferences));
  } catch {
    // Current session remains usable when storage is unavailable.
  }
}

function SettingRow({ field, value, disabled, onChange }: {
  field: typeof fields[number];
  value: number;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [min, max] = limits[field.key];
  const Icon = field.icon;

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") event.currentTarget.blur();
  }

  return (
    <div className="setting-row">
      <Label htmlFor={field.key}><Icon size={17} />{field.label}</Label>
      <div className="stepper">
        <Button size="icon" variant="ghost" aria-label={`ลด${field.label}`} disabled={disabled || value <= min} onClick={() => onChange(value - field.step)}><Minus /></Button>
        {field.key !== "rounds" ? <DurationInput id={field.key} label={field.label} value={value} max={max} disabled={disabled} onChange={onChange} /> : <div className="stepper-value">
          <Input id={field.key} type="number" min={min} max={max} step={1} value={draft ?? value} disabled={disabled}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKey}
            onBlur={(event) => {
              if (draft !== null) onChange(event.currentTarget.valueAsNumber);
              setDraft(null);
            }} />
          <span aria-hidden="true">{field.unit}</span>
        </div>}
        <Button size="icon" variant="ghost" aria-label={`เพิ่ม${field.label}`} disabled={disabled || value >= max} onClick={() => onChange(value + field.step)}><Plus /></Button>
      </div>
    </div>
  );
}

export default function Home() {
  const [mode, setMode] = useState<"interval" | "stopwatch">("interval");
  const [preferences, setPreferences] = useState<Preferences>({
    settings: presets[0].settings, sound: true, intervalStyle: "short", timeline: defaultTimeline,
  });
  const { settings, sound, intervalStyle, timeline } = preferences;
  const [fullscreen, setFullscreen] = useState(false);
  const [intervalClock, setIntervalClock] = useState(emptyClock);
  const [stopwatchClock, setStopwatchClock] = useState(emptyClock);
  const [laps, setLaps] = useState<number[]>([]);
  const [now, setNow] = useState(0);
  const audioContext = useRef<AudioContext | null>(null);
  const lastCue = useRef<{ index: number; seconds: number } | null>(null);

  const interval = mode === "interval";
  const advanced = intervalStyle === "advanced";
  const plan = useMemo(() => advanced ? makeTimelinePlan(timeline) : makePlan(settings), [advanced, timeline, settings]);
  const { phases, total } = plan ?? emptyPlan;
  const canStart = !interval || plan !== null;
  const elapsed = elapsedAt(interval ? intervalClock : stopwatchClock, now);
  const phaseIndex = phases.findIndex((item) => item.end > elapsed);
  const complete = interval && plan !== null && elapsed >= total;
  const phase = interval ? phases[phaseIndex] : undefined;
  const nextPhase = interval ? phases[phaseIndex + 1] : undefined;
  const seconds = phase ? Math.ceil((phase.end - elapsed) / 1000) : 0;
  const intervalStarted = intervalClock.elapsed > 0 || intervalClock.startedAt !== null;
  const settingsLocked = intervalStarted && elapsedAt(intervalClock, now) < total;
  const running = (interval ? intervalClock : stopwatchClock).startedAt !== null && !complete;
  const paused = !running && !complete && (interval ? intervalStarted : stopwatchClock.elapsed > 0);
  const display = !canStart ? "--:--" : interval ? formatTime(phase ? phase.end - elapsed : 0, true) : formatTime(elapsed);
  const phaseName = phase ? phase.title || phaseLabels[phase.kind] : complete ? "ครบทุกช่วง" : "ตั้งเวลาของแต่ละช่วง";
  const status = !canStart ? "ตรวจสอบเวลา" : complete ? "เสร็จแล้ว" : paused ? "หยุดชั่วคราว" : running ? "กำลังจับเวลา" : "พร้อมเริ่ม";
  const stage = interval ? (phase?.kind ?? (complete ? "complete" : "prep")) : "stopwatch";
  const progress = phase ? (elapsed - phase.start) / (phase.end - phase.start) : complete ? 1 : 0;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (saved) {
        setPreferences({
          settings: normalizeSettings(saved.settings),
          sound: saved.sound !== false,
          intervalStyle: saved.intervalStyle === "advanced" ? "advanced" : "short",
          timeline: normalizeTimeline(saved.timeline),
        });
      }
    } catch {
      // Defaults also cover unreadable preferences.
    }
    function onFullscreen() {
      setFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => document.removeEventListener("fullscreenchange", onFullscreen);
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setNow(performance.now()), interval ? 40 : 20);
    return () => window.clearInterval(timer);
  }, [interval, running]);

  function playCue(kind: PhaseKind | "complete" | "tick") {
    const context = audioContext.current;
    if (!sound || !context || context.state !== "running") return;
    const tones = { prep: [550], work: [740, 980], rest: [660, 495], complete: [660, 830, 1100], tick: [490] };
    tones[kind].forEach((frequency, index) => {
      const time = context.currentTime + index * 0.13;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.exponentialRampToValueAtTime(kind === "tick" ? 0.09 : 0.21, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(time);
      oscillator.stop(time + 0.13);
    });
  }

  useEffect(() => {
    if (!interval || (!running && !complete)) {
      lastCue.current = null;
      return;
    }
    const previous = lastCue.current;
    lastCue.current = { index: phaseIndex, seconds };
    if (previous && previous.index !== phaseIndex) playCue(phase?.kind ?? "complete");
    else if (previous && previous.seconds !== seconds && seconds > 0 && seconds <= 3) playCue("tick");
  });

  function updatePreferences(changes: Partial<Preferences>) {
    const next = { ...preferences, ...changes };
    setPreferences(next);
    savePreferences(next);
  }

  function updatePlan(changes: Partial<Omit<Preferences, "sound">>) {
    if (settingsLocked) return;
    updatePreferences(changes);
    setIntervalClock(emptyClock);
  }

  function toggleSound() {
    if (!sound) activateAudio();
    updatePreferences({ sound: !sound });
  }

  function activateAudio() {
    if (typeof AudioContext === "undefined") return;
    audioContext.current ??= new AudioContext();
    void audioContext.current.resume().catch(() => {});
  }

  function toggleTimer() {
    if (!canStart) return;
    if (sound && interval) activateAudio();
    const time = performance.now();
    setNow(time);
    const clock = interval ? intervalClock : stopwatchClock;
    const setClock = interval ? setIntervalClock : setStopwatchClock;
    const currentElapsed = elapsedAt(clock, time);
    if (interval && complete) {
      lastCue.current = null;
      setClock({ elapsed: 0, startedAt: time });
    } else if (clock.startedAt !== null) {
      setClock({ elapsed: interval ? Math.min(currentElapsed, total) : currentElapsed, startedAt: null });
    } else {
      setClock({ ...clock, startedAt: time });
    }
  }

  function resetTimer() {
    if (interval) setIntervalClock(emptyClock);
    else {
      setStopwatchClock(emptyClock);
      setLaps([]);
    }
  }

  function advance() {
    const time = performance.now();
    setNow(time);
    if (interval) {
      if (!running && !paused) return;
      const current = phases.find((item) => item.end > elapsedAt(intervalClock, time));
      if (current) setIntervalClock({ elapsed: current.end, startedAt: running ? time : null });
    } else if (running) {
      setLaps((entries) => [...entries, elapsedAt(stopwatchClock, time)]);
    }
  }

  function toggleFullscreen() {
    const request = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    void request.catch(() => {});
  }

  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest("input, textarea, [data-slot=select-trigger], [role=listbox]"))) return;
      if (event.code === "Space" && !(event.target instanceof HTMLElement && event.target.closest("button, a"))) {
        event.preventDefault();
        toggleTimer();
      }
      if (event.code === "KeyR") resetTimer();
      if (event.code === "KeyF") toggleFullscreen();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const StageIcon = phase ? phaseIcons[phase.kind] : complete ? CircleCheck : Timer;
  const activePreset = presets.find((preset) => fields.every(({ key }) => preset.settings[key] === settings[key]))?.name;

  return (
    <div className="shell">
      <header className="header">
        <div className="brand">
          <span className="brand-mark"><Activity size={24} strokeWidth={2.5} /></span>
          <span>Pace<span className="brand-period">.</span></span>
          <span className="brand-version">v{version}</span>
        </div>
        <nav className="mode-switch" aria-label="โหมดจับเวลา">
          <Button variant="ghost" aria-pressed={interval} disabled={!interval && running} onClick={() => setMode("interval")}><Timer />อินเทอร์วัล</Button>
          <Button variant="ghost" aria-pressed={!interval} disabled={interval && running} onClick={() => setMode("stopwatch")}><Watch />สต็อปวอตช์</Button>
        </nav>
        <div className="header-actions">
          <Button size="icon" variant="outline" aria-label="เสียงเตือน" aria-pressed={sound} title={sound ? "ปิดเสียงเตือน" : "เปิดเสียงเตือน"} onClick={toggleSound}>{sound ? <Volume2 /> : <VolumeX />}</Button>
          <Button size="icon" variant="outline" aria-label={fullscreen ? "ออกจากเต็มจอ" : "เต็มจอ"} title={fullscreen ? "ออกจากเต็มจอ (F)" : "เต็มจอ (F)"} onClick={toggleFullscreen}>{fullscreen ? <Minimize /> : <Maximize />}</Button>
        </div>
      </header>

      <main className="workspace">
        <div className="page-heading">
          <h1>{interval ? "ตัวจับเวลาออกกำลังกาย" : "นาฬิกาจับเวลา"}</h1>
          <p>{!interval ? "จับเวลาต่อเนื่องและบันทึกเวลาแต่ละรอบ" : advanced ? "จัดลำดับช่วงฝึกและกำหนดเวลาแยกแต่ละช่วง" : "ตั้งเวลาออกแรงและพัก แล้วเริ่มรอบฝึกของคุณ"}</p>
        </div>

        <div className="dashboard">
          <section className="timer-card" aria-label={interval ? "ตัวจับเวลาอินเทอร์วัล" : "สต็อปวอตช์"} data-stage={stage}>
            <div className="timer-top">
              <span className="timer-mode"><AudioLines size={17} />{interval ? "เวลาที่เหลือ" : "เวลาสะสม"}</span>
              <span className="status" role="status"><span />{status}</span>
            </div>

            <div className="timer-readout">
              {interval && <div className="phase-pill" aria-live="polite"><StageIcon size={16} /><span>{phaseName}</span></div>}
              <CountingClock key={mode} time={display} countsDown={interval} fraction={interval ? "" : `.${String(Math.floor(elapsed / 10) % 100).padStart(2, "0")}`} />
              {interval && canStart && <div className="round-count">{advanced ? "ช่วง" : "รอบ"} <strong>{phase?.round ?? (advanced ? timeline.length : settings.rounds)}</strong><span>/</span>{advanced ? timeline.length : settings.rounds}</div>}
            </div>

            {interval && <Progress className="phase-track" aria-label="ความคืบหน้าของช่วง" value={progress * 100} />}
            <div className="timer-actions">
              <Button variant="outline" onClick={resetTimer} aria-label="รีเซ็ตเวลา" title="รีเซ็ตเวลา (R)"><RotateCcw /><span>รีเซ็ต</span></Button>
              <Button className="primary-action" onClick={toggleTimer} disabled={!canStart}>{running ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
                {running ? "หยุดชั่วคราว" : complete ? "เริ่มใหม่" : paused ? "ทำต่อ" : "เริ่มจับเวลา"}
              </Button>
              <Button variant="outline" onClick={advance} disabled={interval ? !running && !paused : !running} aria-label={interval ? "ข้ามช่วง" : "บันทึกรอบ"}>
                {interval ? <SkipForward /> : <Flag />}<span>{interval ? "ข้ามช่วง" : "บันทึกรอบ"}</span>
              </Button>
            </div>
          </section>

          {interval ? (
            <aside className="side-panel" aria-label="ตั้งค่าการฝึก">
              <div className="panel-section">
                <div className="panel-heading"><span className="section-icon"><Settings2 size={19} /></span><h2>ตั้งค่าการฝึก</h2></div>
                <div className="mode-switch interval-style" role="group" aria-label="รูปแบบอินเทอร์วัล">
                  <Button variant="ghost" aria-pressed={!advanced} disabled={settingsLocked} onClick={() => advanced && updatePlan({ intervalStyle: "short" })}>Short</Button>
                  <Button variant="ghost" aria-pressed={advanced} disabled={settingsLocked} onClick={() => !advanced && updatePlan({ intervalStyle: "advanced" })}>Advanced</Button>
                </div>
                {settingsLocked && <p className="settings-hint">รีเซ็ตเวลาเพื่อเปลี่ยนการตั้งค่า</p>}
                {advanced ? (
                  <TimelineEditor rows={timeline} locked={settingsLocked} activeIndex={settingsLocked ? phaseIndex : -1}
                    onChange={(rows) => updatePlan({ timeline: rows })} />
                ) : <div className="settings-list">
                  {fields.map((field) => <SettingRow key={field.key} field={field} value={settings[field.key]} disabled={settingsLocked}
                    onChange={(value) => updatePlan({ settings: { ...settings, [field.key]: boundedSetting(field.key, value, settings[field.key]) } })} />)}
                </div>}
              </div>
              {!advanced && <div className="panel-section preset-section">
                <div className="panel-heading"><span className="section-icon"><Dumbbell size={19} /></span><h2>โปรแกรมสำเร็จรูป</h2></div>
                <div className="preset-list">
                  {presets.map((preset) => (
                    <Button key={preset.name} variant="outline" disabled={settingsLocked} aria-pressed={activePreset === preset.name} onClick={() => updatePlan({ settings: { ...preset.settings } })}>
                      <strong>{preset.name}</strong><span>{preset.settings.work} / {preset.settings.rest} วิ</span>
                    </Button>
                  ))}
                </div>
              </div>}
            </aside>
          ) : (
            <aside className="side-panel lap-panel" aria-label="เวลาต่อรอบ">
              <div className="panel-heading"><span className="section-icon"><Flag size={19} /></span><h2>เวลาต่อรอบ</h2></div>
              {laps.length ? (
                <ol className="lap-list">
                  {laps.map((time, index) => {
                    const lap = time - (laps[index - 1] ?? 0);
                    return <li key={index}><span>รอบ {index + 1}</span><strong>{formatTime(lap)}.{String(Math.floor(lap / 10) % 100).padStart(2, "0")}</strong></li>;
                  }).reverse()}
                </ol>
              ) : <p className="empty-laps">กด “บันทึกรอบ” ระหว่างจับเวลา</p>}
            </aside>
          )}

          {interval && (
            <section className="session-summary" aria-label="สรุปโปรแกรม">
              <div><span className="section-icon"><Timer size={19} /></span><span>เวลารวม<strong>{canStart ? <CountingDuration milliseconds={total} /> : "—"}</strong></span></div>
              <div><span className="section-icon"><ArrowRight size={19} /></span><span>ช่วงถัดไป<strong>{complete || !canStart ? "—" : nextPhase ? `${nextPhase.title || phaseLabels[nextPhase.kind]} · ${formatTime(nextPhase.end - nextPhase.start)}` : "จบการฝึก"}</strong></span></div>
            </section>
          )}
        </div>

        <footer className="shortcuts" aria-label="ปุ่มลัด">
          <span><kbd>Space</kbd> เริ่ม / หยุด</span><span><kbd>R</kbd> รีเซ็ต</span><span><kbd>F</kbd> เต็มจอ</span>
        </footer>
      </main>
    </div>
  );
}
