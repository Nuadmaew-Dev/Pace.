"use client";

import {
  ArrowRight, AudioLines, CircleCheck, Dumbbell, Flag, Hourglass, Layers3,
  Maximize, Minimize, Minus, Pause, Play, Plus, RotateCcw, Settings2, SkipForward,
  Timer, Volume2, VolumeX, Watch, Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { AppSettings } from "@/components/app-settings";
import { CountingClock } from "@/components/counting-clock";
import { CountingDuration } from "@/components/counting-duration";
import { TimelineEditor } from "@/components/timeline-editor";
import { WorkoutLibrary } from "@/components/workout-library";
import { Button } from "@/components/ui/button";
import { DurationInput } from "@/components/ui/duration-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { productName, version } from "@/package.json";
import { defaultAppearance, normalizeAppearance, type Appearance } from "@/lib/appearance";
import { translations, type Copy } from "@/lib/copy";
import { defaultCues, defaultDisplay, normalizeCues, normalizeDisplay, type Cues, type Display } from "@/lib/device-preferences";
import { useScreenWakeLock } from "@/lib/use-screen-wake-lock";
import { normalizeLibrary, type SavedWorkout, type Workout } from "@/lib/workout-library";
import {
  boundedSetting, defaultTimeline, elapsedAt, emptyClock, formatMilliseconds, formatTime, limits, makePlan,
  makeTimelinePlan, normalizeSettings, normalizeTimeline, presets,
  type PhaseKind, type Settings,
} from "@/lib/timing";

const storageKey = "pace.preferences";
const phaseIcons = { prep: Hourglass, work: Zap, rest: Timer };
const emptyPlan = { phases: [], total: 0 };
type Preferences = Workout & { sound: boolean; appearance: Appearance; display: Display; cues: Cues; library: SavedWorkout[] };
const fields = [
  { key: "prep", icon: Hourglass, step: 5 },
  { key: "work", icon: Zap, step: 5 },
  { key: "rest", icon: Timer, step: 5 },
  { key: "rounds", icon: Layers3, step: 1 },
] as const;

function savePreferences(preferences: Preferences) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(preferences));
    return true;
  } catch {
    return false;
  }
}

function SettingRow({ field, copy, value, disabled, onChange }: {
  field: typeof fields[number];
  copy: Copy;
  value: number;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [min, max] = limits[field.key];
  const Icon = field.icon;
  const label = field.key === "rounds" ? copy.rounds : copy.phase[field.key];

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") event.currentTarget.blur();
  }

  return (
    <div className="setting-row">
      <Label htmlFor={field.key}><Icon size={17} />{label}</Label>
      <div className="stepper">
        <Button size="icon" variant="ghost" aria-label={copy.decrease(label)} disabled={disabled || value <= min} onClick={() => onChange(value - field.step)}><Minus /></Button>
        {field.key !== "rounds" ? <DurationInput id={field.key} label={label} units={copy.units} value={value} max={max} disabled={disabled} onChange={onChange} /> : <div className="stepper-value">
          <Input id={field.key} type="number" min={min} max={max} step={1} value={draft ?? value} disabled={disabled}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKey}
            onBlur={(event) => {
              if (draft !== null) onChange(event.currentTarget.valueAsNumber);
              setDraft(null);
            }} />
          <span aria-hidden="true">{copy.round.toLowerCase()}</span>
        </div>}
        <Button size="icon" variant="ghost" aria-label={copy.increase(label)} disabled={disabled || value >= max} onClick={() => onChange(value + field.step)}><Plus /></Button>
      </div>
    </div>
  );
}

export default function Home() {
  const [mode, setMode] = useState<"interval" | "stopwatch">("interval");
  const [preferences, setPreferences] = useState<Preferences>({
    settings: presets[0].settings, sound: true, intervalStyle: "short", timeline: defaultTimeline, appearance: defaultAppearance,
    display: defaultDisplay, cues: defaultCues, library: [],
  });
  const { settings, sound, intervalStyle, timeline, appearance, display: displayOptions, cues, library } = preferences;
  const fullLayout = displayOptions.layout === "full";
  const copy = translations[appearance.language];
  const [storageFailed, setStorageFailed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [compactHeader, setCompactHeader] = useState(false);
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
  const counterPhase = complete ? phases.at(-1) : phase;
  const stageTotal = counterPhase?.repeat?.total ?? (advanced ? timeline.length : settings.rounds);
  const currentStage = counterPhase?.repeat?.current ?? counterPhase?.round ?? stageTotal;
  const hasRepeatGroup = advanced && timeline.some((item) => item.kind === "group");
  const seconds = phase ? Math.ceil((phase.end - elapsed) / 1000) : 0;
  const intervalStarted = intervalClock.elapsed > 0 || intervalClock.startedAt !== null;
  const settingsLocked = intervalStarted && elapsedAt(intervalClock, now) < total;
  const running = (interval ? intervalClock : stopwatchClock).startedAt !== null && !complete;
  const paused = !running && !complete && (interval ? intervalStarted : stopwatchClock.elapsed > 0);
  const displayedMs = interval ? (phase ? phase.end - elapsed : 0) : elapsed;
  const display = canStart ? formatTime(displayedMs) : "--:--";
  const fraction = displayOptions.milliseconds ? (canStart ? formatMilliseconds(displayedMs) : ".---") : "";
  const phaseName = phase ? phase.title || copy.phase[phase.kind] : complete ? copy.allStages : copy.setDurations;
  const status = !canStart ? copy.checkTime : complete ? copy.finished : paused ? copy.paused : running ? copy.running : copy.ready;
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
          appearance: normalizeAppearance(saved.appearance),
          display: normalizeDisplay(saved.display),
          cues: normalizeCues(saved.cues),
          library: normalizeLibrary(saved.library),
        });
      }
    } catch {
      // Defaults also cover unreadable preferences.
    }
    function onFullscreen() {
      setFullscreen(Boolean(document.fullscreenElement));
    }
    function onScroll() {
      setCompactHeader(window.scrollY > 24);
    }
    onScroll();
    document.addEventListener("fullscreenchange", onFullscreen);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreen);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = appearance.language;
    root.dataset.theme = appearance.theme;
    root.style.setProperty("--user-accent", appearance.accent);
  }, [appearance]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setNow(performance.now()), 20);
    return () => window.clearInterval(timer);
  }, [running]);

  useScreenWakeLock(running && displayOptions.keepAwake);

  function playCue(kind: PhaseKind | "complete" | "tick", preview = false) {
    const context = audioContext.current;
    if ((!sound && !preview) || !context || context.state !== "running") return;
    const cue = kind === "work" || kind === "rest" || kind === "complete" ? cues[kind] : undefined;
    if (cue?.tone === "silent" || cue?.volume === 0) return;
    const pitch = cue?.tone === "soft" ? 0.75 : cue?.tone === "bright" ? 1.28 : 1;
    const volume = (kind === "tick" ? 0.09 : 0.21) * ((cue?.volume ?? 100) / 100);
    const tones = { prep: [550], work: [740, 980], rest: [660, 495], complete: [660, 830, 1100], tick: [490] };
    tones[kind].forEach((frequency, index) => {
      const time = context.currentTime + index * 0.13;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = frequency * pitch;
      oscillator.type = cue?.tone === "bright" ? "triangle" : "sine";
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.exponentialRampToValueAtTime(volume, time + 0.01);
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
    setStorageFailed(!savePreferences(next));
  }

  function updatePlan(changes: Partial<Workout>) {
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
    return audioContext.current.resume().catch(() => {});
  }

  function toggleTimer() {
    if (!canStart) return;
    if (sound && interval) {
      const activation = activateAudio();
      const initialPhase = phases[0];
      if ((!intervalStarted || complete) && initialPhase) void activation?.then(() => playCue(initialPhase.kind));
    }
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
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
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
    <div className="shell" data-layout={displayOptions.layout}
      style={{ "--digit-scale": displayOptions.size === "auto" ? 1 : displayOptions.size / 100 } as CSSProperties}>
      <header className="header" data-compact={compactHeader || undefined}>
        <div className="header-content">
          <div className="brand">
            <img className="brand-mark" src="/nuadmaew-pace.png" width={42} height={42} alt="" />
            <span className="brand-label">
              <span>{productName}<span className="brand-period">.</span></span>
              <span className="brand-version">v{version}</span>
            </span>
          </div>
          <nav className="mode-switch" aria-label={copy.timerMode}>
            <Button variant="ghost" aria-pressed={interval} disabled={!interval && running} onClick={() => setMode("interval")}><Timer />{copy.interval}</Button>
            <Button variant="ghost" aria-pressed={!interval} disabled={interval && running} onClick={() => setMode("stopwatch")}><Watch />{copy.stopwatch}</Button>
          </nav>
          <div className="header-actions">
            <Button size="icon" variant="outline" aria-label={copy.sound} aria-pressed={sound} title={sound ? copy.mute : copy.unmute} onClick={toggleSound}>{sound ? <Volume2 /> : <VolumeX />}</Button>
            <Button size="icon" variant="outline" aria-label={fullscreen ? copy.exitFullscreen : copy.fullscreen} title={`${fullscreen ? copy.exitFullscreen : copy.fullscreen} (F)`} onClick={toggleFullscreen}>{fullscreen ? <Minimize /> : <Maximize />}</Button>
            <AppSettings value={appearance} display={displayOptions} cues={cues} copy={copy}
              onChange={(value) => updatePreferences({ appearance: value })}
              onDisplayChange={(value) => updatePreferences({ display: value })}
              onCuesChange={(value) => updatePreferences({ cues: value })}
              onSoundPreview={(kind) => { void activateAudio()?.then(() => playCue(kind, true)); }} />
          </div>
        </div>
      </header>

      <main className="workspace">
        {storageFailed && <p className="storage-status" role="status">{copy.storageFailed}</p>}
        <div className="page-heading">
          <h1>{interval ? copy.intervalTitle : copy.stopwatchTitle}</h1>
          <p>{!interval ? copy.stopwatchHelp : advanced ? copy.advancedHelp : copy.intervalHelp}</p>
        </div>

        <div className="dashboard">
          <section className="timer-card" aria-label={interval ? copy.intervalTitle : copy.stopwatch} data-stage={stage}>
            <div className="timer-top">
              <span className="timer-mode"><AudioLines size={17} />{interval ? copy.remaining : copy.elapsed}</span>
              <span className="status" role="status"><span />{status}</span>
            </div>

            <div className="timer-readout">
              {interval && <div className="phase-pill" aria-live="polite"><StageIcon size={16} /><span>{phaseName}</span></div>}
              <CountingClock key={mode} time={display} countsDown={interval} fraction={fraction} animation={displayOptions.animation} />
              {interval && canStart && displayOptions.rounds && (
                <>
                  <div className="round-count">{advanced ? copy.stage : copy.round} <strong>{currentStage}</strong><span>/</span>{stageTotal}</div>
                  {hasRepeatGroup && <div className="stage-detail">{copy.overallStage} {complete ? phases.length : phaseIndex + 1} / {phases.length}</div>}
                </>
              )}
            </div>

            {interval && displayOptions.progress && <Progress className="phase-track" aria-label={copy.progress} value={progress * 100} />}
            <div className="timer-actions">
              <Button variant="outline" onClick={resetTimer} aria-label={copy.resetTimer} title={`${copy.resetTimer} (R)`}><RotateCcw /><span>{copy.reset}</span></Button>
              <Button className="primary-action" onClick={toggleTimer} disabled={!canStart}>{running ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
                {running ? copy.pause : complete ? copy.restart : paused ? copy.resume : copy.start}
              </Button>
              <Button variant="outline" onClick={advance} disabled={interval ? !running && !paused : !running} aria-label={interval ? copy.skip : copy.lap}>
                {interval ? <SkipForward /> : <Flag />}<span>{interval ? copy.skip : copy.lap}</span>
              </Button>
            </div>
          </section>

          {fullLayout && (interval ? (
            <aside className="side-panel" aria-label={copy.workoutSetup}>
              <div className="panel-section">
                <div className="panel-heading"><span className="section-icon"><Settings2 size={19} /></span><h2>{copy.workoutSetup}</h2></div>
                <WorkoutLibrary entries={library} copy={copy} locked={settingsLocked} canSave={canStart}
                  onSave={(name) => updatePreferences({ library: [...library, { id: crypto.randomUUID(), name, workout: { settings, intervalStyle, timeline } }] })}
                  onLoad={updatePlan} onDelete={(id) => updatePreferences({ library: library.filter((entry) => entry.id !== id) })} />
                <div className="mode-switch interval-style" role="group" aria-label={copy.intervalStyle}>
                  <Button variant="ghost" aria-pressed={!advanced} disabled={settingsLocked} onClick={() => advanced && updatePlan({ intervalStyle: "short" })}>{copy.short}</Button>
                  <Button variant="ghost" aria-pressed={advanced} disabled={settingsLocked} onClick={() => !advanced && updatePlan({ intervalStyle: "advanced" })}>{copy.advanced}</Button>
                </div>
                {settingsLocked && <p className="settings-hint">{copy.unlockSetup}</p>}
                {advanced ? (
                  <TimelineEditor items={timeline} locked={settingsLocked} activeId={settingsLocked ? phase?.sourceId : undefined} copy={copy}
                    onChange={(rows) => updatePlan({ timeline: rows })} />
                ) : <div className="settings-list">
                  {fields.map((field) => <SettingRow key={field.key} field={field} copy={copy} value={settings[field.key]} disabled={settingsLocked}
                    onChange={(value) => updatePlan({ settings: { ...settings, [field.key]: boundedSetting(field.key, value, settings[field.key]) } })} />)}
                </div>}
              </div>
              {!advanced && <div className="panel-section preset-section">
                <div className="panel-heading"><span className="section-icon"><Dumbbell size={19} /></span><h2>{copy.presets}</h2></div>
                <div className="preset-list">
                  {presets.map((preset) => (
                    <Button key={preset.name} variant="outline" disabled={settingsLocked} aria-pressed={activePreset === preset.name} onClick={() => updatePlan({ settings: { ...preset.settings } })}>
                      <strong>{preset.name}</strong><span>{preset.settings.work} / {preset.settings.rest} {copy.units.secondShort}</span>
                    </Button>
                  ))}
                </div>
              </div>}
            </aside>
          ) : (
            <aside className="side-panel lap-panel" aria-label={copy.lapTimes}>
              <div className="panel-heading"><span className="section-icon"><Flag size={19} /></span><h2>{copy.lapTimes}</h2></div>
              {laps.length ? (
                <ol className="lap-list">
                  {laps.map((time, index) => {
                    const lap = time - (laps[index - 1] ?? 0);
                    return <li key={index}><span>{copy.lap} {index + 1}</span><strong>{formatTime(lap)}{formatMilliseconds(lap)}</strong></li>;
                  }).reverse()}
                </ol>
              ) : <p className="empty-laps">{copy.noLaps}</p>}
            </aside>
          ))}

          {interval && (fullLayout || displayOptions.next) && (
            <section className="session-summary" aria-label={copy.summary}>
              {fullLayout && <div><span className="section-icon"><Timer size={19} /></span><span>{copy.total}<strong>{canStart ? <CountingDuration milliseconds={total} /> : "—"}</strong></span></div>}
              {displayOptions.next && <div><span className="section-icon"><ArrowRight size={19} /></span><span>{copy.next}<strong>{complete || !canStart ? "—" : nextPhase ? `${nextPhase.title || copy.phase[nextPhase.kind]} · ${formatTime(nextPhase.end - nextPhase.start)}` : copy.workoutEnds}</strong></span></div>}
            </section>
          )}
        </div>

        <footer className="shortcuts" aria-label={copy.shortcuts}>
          <span><kbd>Space</kbd> {copy.startPause}</span><span><kbd>R</kbd> {copy.reset}</span><span><kbd>F</kbd> {copy.fullscreen}</span>
        </footer>
      </main>
    </div>
  );
}
