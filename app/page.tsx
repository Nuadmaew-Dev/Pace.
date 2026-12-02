"use client";

import {
  Bell,
  ArrowRight, AudioLines, CircleCheck, Flag, Hourglass,
  Maximize, Minimize, Pause, Play, Plus, RotateCcw, SkipForward, Target,
  Timer, Volume2, VolumeX, Watch, Zap,
} from "lucide-react";
import { AlarmsPage } from "@/components/alarms-page";
import { alarmTranslations, nextAlarmTime, normalizeAlarms, snoozeMilliseconds, type Alarm } from "@/lib/alarms";
import { useAlarmScheduler } from "@/lib/use-alarm-scheduler";
import { NotificationSettings } from "@/components/notification-settings";
import { normalizeNotificationPreference, notificationTranslations, type NotificationPreference } from "@/lib/notification-preferences";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { AppSettings } from "@/components/app-settings";
import { CountingClock } from "@/components/counting-clock";
import { CountingDuration } from "@/components/counting-duration";
import { HistoryPage } from "@/components/history-page";
import { CustomTimerGrid } from "@/components/layout-board";
import { LayoutStudio } from "@/components/layout-studio";
import { QuickTimerSetup } from "@/components/quick-timer-setup";
import { WorkoutSetup, WorkoutSetupDrawer } from "@/components/workout-setup";
import { WorkoutsPage } from "@/components/workouts-page";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { productName, version } from "@/package.json";
import { defaultAppearance, normalizeAppearance, type Appearance } from "@/lib/appearance";
import { translations } from "@/lib/copy";
import { defaultCues, defaultDisplay, normalizeCues, normalizeDisplay, type Cues, type Display } from "@/lib/device-preferences";
import { layoutReady, normalizeLayouts, type SavedLayout } from "@/lib/layout-studio";
import { pagesTranslations } from "@/lib/pages-copy";
import { defaultQuickSettings, normalizeQuickSettings, quickModes, quickTimerState, quickTranslations, type QuickMode, type QuickSettings } from "@/lib/quick-timers";
import { useScreenWakeLock } from "@/lib/use-screen-wake-lock";
import { mergeWorkoutTemplates, normalizeLibrary, type SavedWorkout, type TemplateWorkout, type Workout } from "@/lib/workout-library";
import { finishRun, normalizeHistory, runDuration, type HistoryEntry, type WorkoutRun } from "@/lib/workout-history";
import {
  defaultTimeline, elapsedAt, emptyClock, formatMilliseconds, formatTime, makePlan,
  makeTimelinePlan, normalizeSettings, normalizeTimeline, presets,
  type Clock, type PhaseKind,
} from "@/lib/timing";

const storageKey = "pace.preferences";
const phaseIcons = { prep: Hourglass, work: Zap, rest: Timer };
const quickIcons = { countdown: Hourglass, emom: Zap, amrap: Target };
type Mode = "interval" | "stopwatch" | QuickMode;
const emptyPlan = { phases: [], total: 0 };
const primaryPages = ["timer", "workouts", "studio", "history"] as const;
const pages = [...primaryPages, "alarms"] as const;
type Page = typeof pages[number];
function pageFromHash(): Page {
  return pages.find((page) => `#${page}` === window.location.hash) ?? "timer";
}
type Preferences = Workout & {
  sound: boolean; appearance: Appearance; display: Display; cues: Cues; library: SavedWorkout[];
  savedLayouts: SavedLayout[]; activeLayoutId: string | null; history: HistoryEntry[]; workoutName: string;
  quickSettings: QuickSettings;
  alarms: Alarm[];
  notifications: NotificationPreference;
};
const initialPreferences: Preferences = {
  settings: presets[0].settings, sound: true, intervalStyle: "short", timeline: defaultTimeline, appearance: defaultAppearance,
  display: defaultDisplay, cues: defaultCues, library: [],
  savedLayouts: [], activeLayoutId: null, history: [], workoutName: "", quickSettings: defaultQuickSettings, alarms: [], notifications: "ask",
};
function savePreferences(preferences: Preferences) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(preferences));
    return true;
  } catch {
    return false;
  }
}

export default function Home() {
  const [page, setPage] = useState<Page>("timer");
  const alarmView = page === "alarms";
  const [mode, setMode] = useState<Mode>("interval");
  const [preferences, setPreferences] = useState(initialPreferences);
  const currentPreferences = useRef(initialPreferences);
  const [startup, setStartup] = useState<"loading" | "ready" | "migration-error">("loading");
  const { settings, sound, intervalStyle, timeline, appearance, display: displayOptions, cues, library, savedLayouts, activeLayoutId, history, workoutName, quickSettings, alarms } = preferences;
  const activeLayout = savedLayouts.find((layout) => layout.id === activeLayoutId && layoutReady(layout.widgets));
  const fullLayout = displayOptions.layout === "full" && !activeLayout;
  const copy = translations[appearance.language];
  const words = pagesTranslations[appearance.language];
  const quickCopy = quickTranslations[appearance.language];
  const alarmCopy = alarmTranslations[appearance.language];
  const notificationCopy = notificationTranslations[appearance.language];
  const [ringingAlarms, setRingingAlarms] = useState<string[]>([]);
  const [storageFailed, setStorageFailed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [compactHeader, setCompactHeader] = useState(false);
  const [intervalClock, setIntervalClock] = useState(emptyClock);
  const [stopwatchClock, setStopwatchClock] = useState(emptyClock);
  const [quickClocks, setQuickClocks] = useState<Partial<Record<QuickMode, Clock>>>({});
  const [amrapRounds, setAmrapRounds] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  const [now, setNow] = useState(0);
  const audioContext = useRef<AudioContext | null>(null);
  const lastCue = useRef<{ index: number; seconds: number } | null>(null);
  const quickCues = useRef<Partial<Record<QuickMode, { round: number; expired: boolean }>>>({});
  const workoutRun = useRef<WorkoutRun | null>(null);

  const interval = mode === "interval";
  const quickMode = mode !== "interval" && mode !== "stopwatch" ? mode : null;
  const activeClock = quickMode ? quickClocks[quickMode] ?? emptyClock : interval ? intervalClock : stopwatchClock;
  const advanced = intervalStyle === "advanced";
  const plan = useMemo(() => advanced ? makeTimelinePlan(timeline) : makePlan(settings), [advanced, timeline, settings]);
  const { phases, total } = plan ?? emptyPlan;
  const canStart = !interval || plan !== null;
  const elapsed = elapsedAt(activeClock, now);
  const quick = quickMode ? quickTimerState(quickMode, quickSettings, elapsed) : null;
  const phaseIndex = phases.findIndex((item) => item.end > elapsed);
  const complete = quick?.complete ?? (interval && plan !== null && elapsed >= total);
  const phase = interval ? phases[phaseIndex] : undefined;
  const nextPhase = interval ? phases[phaseIndex + 1] : undefined;
  const counterPhase = complete ? phases.at(-1) : phase;
  const stageTotal = counterPhase?.repeat?.total ?? (advanced ? timeline.length : settings.rounds);
  const currentStage = counterPhase?.repeat?.current ?? counterPhase?.round ?? stageTotal;
  const hasRepeatGroup = advanced && timeline.some((item) => item.kind === "group");
  const seconds = phase ? Math.ceil((phase.end - elapsed) / 1000) : 0;
  const intervalStarted = intervalClock.elapsed > 0 || intervalClock.startedAt !== null;
  const settingsLocked = intervalStarted && elapsedAt(intervalClock, now) < total;
  const running = activeClock.startedAt !== null && !complete;
  const paused = !running && !complete && activeClock.elapsed > 0;
  const hasUnfinishedTimer = running || paused || settingsLocked || stopwatchClock.elapsed > 0 ||
    quickModes.some((option) => {
      const clock = quickClocks[option];
      return clock && clock.elapsed > 0 && !quickTimerState(option, quickSettings, elapsedAt(clock, now)).complete;
    });
  const canLoad = !settingsLocked && (interval || !running);
  const displayedMs = quick?.remaining ?? (interval ? (phase ? phase.end - elapsed : 0) : elapsed);
  const countsDown = interval || (quick !== null && !quick.overtime);
  const wholeSecondMs = quick && countsDown && !displayOptions.milliseconds ? Math.ceil(displayedMs / 1000) * 1000 : displayedMs;
  const display = canStart ? formatTime(wholeSecondMs) : "--:--";
  const fraction = displayOptions.milliseconds ? (canStart ? formatMilliseconds(displayedMs) : ".---") : "";
  const phaseName = phase ? phase.title || copy.phase[phase.kind] : complete ? copy.allStages : copy.setDurations;
  const status = !canStart ? copy.checkTime : complete ? copy.finished : paused ? copy.paused : running ? copy.running : copy.ready;
  const stage = interval ? (phase?.kind ?? (complete ? "complete" : "prep"))
    : quick?.expired ? "complete" : quick ? "work" : "stopwatch";
  const progress = quick?.progress ?? (phase ? (elapsed - phase.start) / (phase.end - phase.start) : complete ? 1 : 0);
  const timerTitle = quickMode ? quickCopy[quickMode] : interval ? copy.intervalTitle : copy.stopwatchTitle;
  const timerHelp = quickMode ? quickCopy.help[quickMode] : !interval ? copy.stopwatchHelp : advanced ? copy.advancedHelp : copy.intervalHelp;

  useEffect(() => {
    let disposed = false;
    async function loadPreferences() {
      let raw: string | null;
      try {
        raw = localStorage.getItem(storageKey);
      } catch {
        if (!disposed) {
          setStorageFailed(true);
          setStartup("ready");
        }
        return;
      }

      const migrate = raw === null && isTauri();
      try {
        if (migrate) raw = await invoke<string | null>("read_legacy_preferences");
        if (disposed) return;
        const saved = JSON.parse(raw ?? "null");
        if (migrate && raw !== null && (!saved || typeof saved !== "object" || Array.isArray(saved))) {
          throw new Error("Invalid legacy preferences");
        }
        if (saved) {
          const loaded: Preferences = {
            settings: normalizeSettings(saved.settings),
            sound: saved.sound !== false,
            intervalStyle: saved.intervalStyle === "advanced" ? "advanced" : "short",
            timeline: normalizeTimeline(saved.timeline),
            appearance: normalizeAppearance(saved.appearance),
            display: normalizeDisplay(saved.display),
            cues: normalizeCues(saved.cues),
            library: normalizeLibrary(saved.library),
            savedLayouts: normalizeLayouts(saved.savedLayouts),
            activeLayoutId: typeof saved.activeLayoutId === "string" ? saved.activeLayoutId : null,
            history: normalizeHistory(saved.history),
            workoutName: typeof saved.workoutName === "string" ? saved.workoutName.slice(0, 48) : "",
            quickSettings: normalizeQuickSettings(saved.quickSettings),
            alarms: normalizeAlarms(saved.alarms),
            notifications: normalizeNotificationPreference(saved.notifications),
          };
          if (migrate && raw !== null) localStorage.setItem(storageKey, raw);
          currentPreferences.current = loaded;
          setPreferences(loaded);
        }
        setStartup("ready");
      } catch {
        if (!disposed) setStartup(migrate ? "migration-error" : "ready");
      }
    }
    void loadPreferences();
    function onFullscreen() {
      setFullscreen(Boolean(document.fullscreenElement));
    }
    function onScroll() {
      setCompactHeader(window.scrollY > 24);
    }
    function onNavigation() { setPage(pageFromHash()); }
    function onPageHide() {
      const run = workoutRun.current;
      if (!run) return;
      const entry = finishRun(run, performance.now(), false);
      if (!entry.elapsed) return;
      workoutRun.current = null;
      const current = currentPreferences.current;
      savePreferences({ ...current, history: [entry, ...current.history] });
    }
    onScroll();
    onNavigation();
    document.addEventListener("fullscreenchange", onFullscreen);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("popstate", onNavigation);
    window.addEventListener("hashchange", onNavigation);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      disposed = true;
      document.removeEventListener("fullscreenchange", onFullscreen);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("popstate", onNavigation);
      window.removeEventListener("hashchange", onNavigation);
      window.removeEventListener("pagehide", onPageHide);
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
    const timer = window.setInterval(() => setNow(performance.now()), page === "timer" ? 20 : 100);
    return () => window.clearInterval(timer);
  }, [running, page]);

  useScreenWakeLock(running && displayOptions.keepAwake);

  const alarmError = useAlarmScheduler(startup === "ready", alarms, alarmCopy, preferences.notifications === "allowed", ({ id, at }) => {
    const alarm = currentPreferences.current.alarms.find((entry) => entry.id === id);
    if (!alarm || nextAlarmTime(alarm, at - 1) !== at) return;
    updatePreferences((current) => ({
      alarms: current.alarms.map((entry) => entry.id === id
        ? { ...entry, lastFired: at, snoozeAt: undefined, enabled: entry.days.length > 0 }
        : entry),
    }));
    setRingingAlarms((current) => current.includes(id) ? current : [...current, id]);
    if (sound) void activateAudio()?.then(() => playCue("complete"));
  }, (id) => {
    const workoutId = currentPreferences.current.alarms.find((alarm) => alarm.id === id)?.workoutId;
    const workout = library.find((entry) => entry.id === workoutId);
    if (workout && canLoad) {
      useWorkout(workout);
      dismissAlarm(id);
    } else {
      navigate("alarms");
    }
  });

  function playCue(kind: PhaseKind | "complete" | "tick", preview = false) {
    const context = audioContext.current;
    if ((!sound && !preview) || !context || context.state !== "running") return;
    const cue = kind === "work" || kind === "rest" || kind === "complete" ? cues[kind] : undefined;
    if (cue?.tone === "silent" || cue?.volume === 0) return;
    const custom = cue?.tone === "custom" ? cue.custom : undefined;
    const pitch = cue?.tone === "soft" ? 0.75 : cue?.tone === "bright" ? 1.28 : 1;
    const volume = (kind === "tick" ? 0.09 : 0.21) * ((cue?.volume ?? 100) / 100);
    const tones = { prep: [550], work: [740, 980], rest: [660, 495], complete: [660, 830, 1100], tick: [490] };
    const frequencies = custom ? Array.from({ length: custom.repeats }, () => custom.frequency) : tones[kind];
    const duration = custom ? custom.duration / 1000 : 0.13;
    const spacing = custom ? duration + 0.075 : duration;
    const wave = custom?.wave ?? (cue?.tone === "bright" ? "triangle" : "sine");
    const start = context.currentTime;
    frequencies.forEach((frequency, index) => {
      const time = start + index * spacing;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = frequency * pitch;
      oscillator.type = wave;
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.exponentialRampToValueAtTime(volume, time + 0.01);
      if (custom) gain.gain.setValueAtTime(volume, time + duration - 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration - 0.01);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(time);
      oscillator.stop(time + duration);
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

  useEffect(() => {
    if (!quickMode || !quick) return;
    const previous = quickCues.current[quickMode];
    if (!previous) return;
    quickCues.current[quickMode] = { round: quick.round, expired: quick.expired };
    if (quick.expired && !previous.expired) playCue("complete");
    else if (!quick.expired && quickMode === "emom" && quick.round > previous.round) playCue("work");
  });

  function updatePreferences(changes: Partial<Preferences> | ((current: Preferences) => Partial<Preferences>)) {
    const current = currentPreferences.current;
    const next = { ...current, ...(typeof changes === "function" ? changes(current) : changes) };
    currentPreferences.current = next;
    setPreferences(next);
    setStorageFailed(!savePreferences(next));
  }

  function updatePlan(changes: Partial<Workout>) {
    if (settingsLocked) return;
    updatePreferences(changes);
    setIntervalClock(emptyClock);
  }

  function dismissAlarm(id: string) {
    setRingingAlarms((entries) => entries.filter((entry) => entry !== id));
  }

  function saveAlarm(alarm: Alarm) {
    void activateAudio();
    updatePreferences((current) => ({
      alarms: current.alarms.some((entry) => entry.id === alarm.id)
        ? current.alarms.map((entry) => entry.id === alarm.id ? alarm : entry)
        : [...current.alarms, alarm],
    }));
    dismissAlarm(alarm.id);
  }

  function navigate(next: Page) {
    if (page === next) return;
    window.history.pushState(null, "", next === "timer" ? window.location.pathname : `#${next}`);
    setPage(next);
    setNow(performance.now());
    window.scrollTo(0, 0);
  }

  function showTimer(next: Mode) {
    if (running && mode !== next) return;
    setMode(next);
    navigate("timer");
  }

  function useWorkout(entry: TemplateWorkout, returnToTimer = true) {
    if (!canLoad) return;
    updatePreferences({ ...entry.workout, workoutName: entry.name });
    setIntervalClock(emptyClock);
    setMode("interval");
    if (returnToTimer) navigate("timer");
  }

  function rememberRun(time: number, completed: boolean, overshoot = 0) {
    const run = workoutRun.current;
    if (!run) return;
    workoutRun.current = null;
    const entry = finishRun(run, time, completed, overshoot);
    if (entry.elapsed || completed) updatePreferences((current) => ({ history: [entry, ...current.history] }));
  }

  useEffect(() => {
    if (interval && complete) rememberRun(now, true, Math.max(0, elapsed - total));
  });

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
    const time = performance.now();
    setNow(time);
    if (quickMode) {
      if (running) {
        setQuickClocks((clocks) => ({ ...clocks, [quickMode]: { elapsed: elapsedAt(activeClock, time), startedAt: null } }));
      } else {
        const activation = sound ? activateAudio() : undefined;
        if (!paused) {
          quickCues.current[quickMode] = { round: 1, expired: false };
          if (quickMode === "amrap") setAmrapRounds(0);
          if (quickMode === "emom") void activation?.then(() => playCue("work"));
        }
        setQuickClocks((clocks) => ({ ...clocks, [quickMode]: { elapsed: paused ? activeClock.elapsed : 0, startedAt: time } }));
      }
      return;
    }
    if (sound && interval) {
      const activation = activateAudio();
      const initialPhase = phases[0];
      if ((!intervalStarted || complete) && initialPhase) void activation?.then(() => playCue(initialPhase.kind));
    }
    const clock = interval ? intervalClock : stopwatchClock;
    const setClock = interval ? setIntervalClock : setStopwatchClock;
    const currentElapsed = elapsedAt(clock, time);
    if (interval) {
      if (complete) rememberRun(time, true, Math.max(0, currentElapsed - total));
      const run = workoutRun.current;
      if (complete || clock.startedAt === null) {
        workoutRun.current = run ? { ...run, runningSince: time } : {
          id: crypto.randomUUID(), name: workoutName || words.untitled, workout: { settings, intervalStyle, timeline },
          startedAt: Date.now(), elapsed: 0, runningSince: time, skipped: false,
        };
      } else if (currentElapsed >= total) {
        rememberRun(time, true, currentElapsed - total);
      } else if (run) {
        workoutRun.current = { ...run, elapsed: runDuration(run, time), runningSince: null };
      }
    }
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
    if (quickMode) {
      delete quickCues.current[quickMode];
      setQuickClocks((clocks) => ({ ...clocks, [quickMode]: emptyClock }));
      if (quickMode === "amrap") setAmrapRounds(0);
    } else if (interval) {
      const time = performance.now();
      const duration = elapsedAt(intervalClock, time);
      rememberRun(time, duration >= total, Math.max(0, duration - total));
      setIntervalClock(emptyClock);
    }
    else {
      setStopwatchClock(emptyClock);
      setLaps([]);
    }
  }

  function advance() {
    const time = performance.now();
    setNow(time);
    if (quickMode) {
      if (quickMode === "amrap" && running && !quickTimerState(quickMode, quickSettings, elapsedAt(activeClock, time)).complete) {
        setAmrapRounds((rounds) => rounds + 1);
      }
    } else if (interval) {
      if (!running && !paused) return;
      const current = phases.find((item) => item.end > elapsedAt(intervalClock, time));
      if (current) {
        if (workoutRun.current) workoutRun.current.skipped = true;
        if (current.end === total) rememberRun(time, true);
        setIntervalClock({ elapsed: current.end, startedAt: running ? time : null });
      }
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
      if (startup !== "ready") return;
      if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      if (page !== "timer" && event.code !== "KeyF") return;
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
  const workout = { settings, intervalStyle, timeline };
  const setupProps = {
    workout, copy, locked: settingsLocked, canSave: plan !== null, activeId: settingsLocked ? phase?.sourceId : undefined, library,
    onChange: updatePlan,
    onLoad: (entry: SavedWorkout) => useWorkout(entry, false),
    onSave: (name: string) => updatePreferences((current) => ({ library: [...current.library, { id: crypto.randomUUID(), name, workout }] })),
    onDelete: (id: string) => updatePreferences((current) => ({ library: current.library.filter((entry) => entry.id !== id) })),
  };
  const quickSetupProps = quickMode ? {
    mode: quickMode, settings: quickSettings, copy, words: quickCopy, locked: running || paused,
    onChange: (changes: Partial<QuickSettings>) => {
      if (running || paused) return;
      updatePreferences((current) => ({ quickSettings: normalizeQuickSettings({ ...current.quickSettings, ...changes }) }));
      resetTimer();
    },
  } : null;
  const stageReadout = interval ? <div className="phase-pill" aria-live="polite"><StageIcon size={16} /><span>{phaseName}</span></div> : null;
  const counters = interval && canStart && displayOptions.rounds ? (
    <div className="stage-counters">
      <div className="round-count">{advanced ? copy.stage : copy.round} <strong>{currentStage}</strong><span>/</span>{stageTotal}</div>
      {hasRepeatGroup && <div className="stage-detail">{copy.overallStage} {complete ? phases.length : phaseIndex + 1} / {phases.length}</div>}
    </div>
  ) : null;
  const quickCounter = mode === "emom" && displayOptions.rounds ? (
    <div className="round-count">{copy.round} <strong>{quick?.round}</strong><span>/</span>{quickSettings.emom}</div>
  ) : mode === "amrap" ? (
    <div className="round-count" aria-live="polite">{quickCopy.completedRounds} <strong>{amrapRounds}</strong></div>
  ) : null;
  const actionLabel = interval ? copy.skip : mode === "amrap" ? quickCopy.addRound : copy.lap;
  const ActionIcon = interval ? SkipForward : mode === "amrap" ? Plus : Flag;
  const showThirdAction = !quickMode || mode === "amrap";
  const controls = (
    <div className="timer-actions" data-two-actions={!showThirdAction || undefined}>
      <Button variant="outline" onClick={resetTimer} aria-label={copy.resetTimer} title={`${copy.resetTimer} (R)`}><RotateCcw /><span>{copy.reset}</span></Button>
      <Button className="primary-action" onClick={toggleTimer} disabled={!canStart}>{running ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
        <span>{running ? copy.pause : complete ? copy.restart : paused ? copy.resume : copy.start}</span>
      </Button>
      {showThirdAction && <Button variant="outline" onClick={advance} disabled={interval ? !running && !paused : !running} aria-label={actionLabel} title={actionLabel}>
        <ActionIcon /><span>{actionLabel}</span>
      </Button>}
    </div>
  );
  const progressBar = (interval || quick) && displayOptions.progress ? <Progress className="phase-track" aria-label={copy.progress} value={progress * 100} /> : null;
  const clockReadout = <CountingClock key={mode} time={display} countsDown={countsDown} fraction={fraction} prefix={quick?.overtime ? "+" : ""} animation={displayOptions.animation} />;
  const overallElapsed = Math.min(elapsed, total);
  const overallReadout = interval && plan && (
    <p className="overall-time">
      <span title={copy.elapsed}><span className="sr-only">{copy.elapsed} </span><strong>{formatTime(overallElapsed)}</strong></span>
      <span aria-hidden="true">·</span>
      <span title={`${copy.overallRemaining} / ${copy.total}`}>
        <span className="sr-only">{copy.overallRemaining} </span><strong>{formatTime(Math.ceil((total - overallElapsed) / 1000) * 1000)}</strong>
        <span aria-hidden="true"> / </span><span className="sr-only"> {copy.total} </span>{formatTime(total)}
      </span>
    </p>
  );
  const nextLabel = complete || !canStart ? "—" : nextPhase ? `${nextPhase.title || copy.phase[nextPhase.kind]} · ${formatTime(nextPhase.end - nextPhase.start)}` : copy.workoutEnds;
  const totalLabel = canStart ? <CountingDuration milliseconds={total} /> : "—";
  const timerTop = (
    <div className="timer-top">
      <span className="timer-mode"><AudioLines size={17} />{quick?.overtime ? quickCopy.overtime : countsDown ? copy.remaining : copy.elapsed}</span>
      <div className="timer-top-actions">
        <span className="status" role="status"><span />{status}</span>
        {(interval || quickSetupProps) && <WorkoutSetupDrawer key={mode} copy={copy} description={timerHelp}>
          {quickSetupProps ? <QuickTimerSetup {...quickSetupProps} /> : <WorkoutSetup {...setupProps} />}
        </WorkoutSetupDrawer>}
      </div>
    </div>
  );

  if (startup !== "ready") return (
    <main className="workspace">
      <h1>{productName} v{version}</h1>
      {startup === "loading" ? <p role="status">Loading settings…</p> : <>
        <p role="alert">Couldn’t copy data from Electron. Close Nuadmaew Pace v1.9.0, then retry.</p>
        <Button onClick={() => window.location.reload()}>Retry migration</Button>
      </>}
    </main>
  );

  return (
    <div className="shell" data-layout={page === "timer" ? activeLayout ? "custom" : displayOptions.layout : "full"}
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
          <nav className="mode-switch page-nav" aria-label={words.pages}>
            {primaryPages.map((view) => (
              <Button key={view} variant="ghost" aria-current={page === view || (view === "timer" && alarmView) ? "page" : undefined}
                data-running={view === "timer" && running && page !== "timer" ? true : undefined} onClick={() => navigate(view)}>{words[view]}</Button>
            ))}
          </nav>
          <div className="header-actions">
            <Button size="icon" variant="outline" aria-label={copy.sound} aria-pressed={sound} title={sound ? copy.mute : copy.unmute} onClick={toggleSound}>{sound ? <Volume2 /> : <VolumeX />}</Button>
            <Button size="icon" variant="outline" aria-label={fullscreen ? copy.exitFullscreen : copy.fullscreen} title={`${fullscreen ? copy.exitFullscreen : copy.fullscreen} (F)`} onClick={toggleFullscreen}>{fullscreen ? <Minimize /> : <Maximize />}</Button>
            <AppSettings value={appearance} display={displayOptions} cues={cues} copy={copy} timerActive={hasUnfinishedTimer}
              notificationCopy={notificationCopy} notifications={preferences.notifications}
              onNotificationsChange={(notifications) => updatePreferences({ notifications })}
              onChange={(value) => updatePreferences({ appearance: value })}
              onDisplayChange={(value) => updatePreferences({ display: value,
                ...(value === defaultDisplay || value.layout !== displayOptions.layout ? { activeLayoutId: null } : {}) })}
              onCuesChange={(value) => updatePreferences({ cues: value })}
              onSoundPreview={(kind) => { void activateAudio()?.then(() => playCue(kind, true)); }} />
          </div>
        </div>
      </header>

      <main className="workspace page-transition" key={page === "timer" ? `timer-${mode}` : page}>
        {alarmError && <p className="storage-status" role="alert">{alarmCopy.error}</p>}
        {ringingAlarms.map((id) => {
          const alarm = alarms.find((entry) => entry.id === id);
          if (!alarm) return null;
          const workout = library.find((entry) => entry.id === alarm.workoutId);
          return <div className="alarm-banner" role="alert" key={id}>
            <strong>{alarm.title || alarmCopy.reminder}</strong>
            <div className="feature-actions">
              {workout && <Button disabled={!canLoad} onClick={() => { useWorkout(workout); dismissAlarm(id); }}>{alarmCopy.openWorkout}</Button>}
              <Button variant="outline" onClick={() => saveAlarm({ ...alarm, enabled: true, snoozeAt: Date.now() + snoozeMilliseconds })}>{alarmCopy.snooze}</Button>
              <Button variant="ghost" onClick={() => dismissAlarm(id)}>{alarmCopy.dismiss}</Button>
            </div>
            {workout && !canLoad && <p>{alarmCopy.timerLocked}</p>}
          </div>;
        })}
        {storageFailed && <p className="storage-status" role="status">{copy.storageFailed}</p>}
        {page === "workouts" && <WorkoutsPage entries={library} copy={copy} words={words} locked={!canLoad}
          canSaveCurrent={plan !== null} onSave={(entry) => updatePreferences((current) => ({
            library: current.library.some(({ id }) => id === entry.id) ? current.library.map((item) => item.id === entry.id ? entry : item) : [...current.library, entry],
          }))}
          onSaveCurrent={setupProps.onSave} onUse={useWorkout} onDelete={setupProps.onDelete}
          onImport={(templates) => updatePreferences((current) => ({ library: mergeWorkoutTemplates(current.library, templates) }))} />}
        {page === "history" && <HistoryPage entries={history} copy={copy} words={words} locale={appearance.language === "th" ? "th-TH" : "en"}
          locked={!canLoad} onUse={useWorkout} onDelete={(id) => updatePreferences((current) => ({ history: current.history.filter((entry) => entry.id !== id) }))} />}
        {page === "studio" && <LayoutStudio entries={savedLayouts} activeId={activeLayout?.id ?? null} builtIn={displayOptions.layout} copy={copy} words={words}
          onSave={(layout) => updatePreferences((current) => ({
            savedLayouts: current.savedLayouts.some(({ id }) => id === layout.id)
              ? current.savedLayouts.map((entry) => entry.id === layout.id ? layout : entry) : [...current.savedLayouts, layout],
            activeLayoutId: current.activeLayoutId === layout.id && !layoutReady(layout.widgets) ? null : current.activeLayoutId,
          }))}
          onApply={(id) => { updatePreferences({ activeLayoutId: id }); navigate("timer"); }}
          onDelete={(id) => updatePreferences((current) => ({ savedLayouts: current.savedLayouts.filter((layout) => layout.id !== id),
            activeLayoutId: current.activeLayoutId === id ? null : current.activeLayoutId }))} />}
        {(page === "timer" || alarmView) && (
        <div className="timer-heading">
          {!alarmView && <div className="page-heading">
            <h1>{timerTitle}</h1>
            <p>{timerHelp}</p>
          </div>}
          <div className="timer-toolbar">
            <nav className="mode-switch" aria-label={copy.timerMode}>
              <Button variant="ghost" aria-pressed={!alarmView && interval} disabled={!interval && running} onClick={() => showTimer("interval")}><Timer />{copy.interval}</Button>
              <Button variant="ghost" aria-pressed={!alarmView && mode === "stopwatch"} disabled={mode !== "stopwatch" && running} onClick={() => showTimer("stopwatch")}><Watch />{copy.stopwatch}</Button>
              {quickModes.map((option) => {
                const Icon = quickIcons[option];
                return <Button key={option} variant="ghost" aria-pressed={!alarmView && mode === option} disabled={mode !== option && running}
                  onClick={() => showTimer(option)}><Icon />{quickCopy[option]}</Button>;
              })}
              <Button variant="ghost" aria-pressed={alarmView} onClick={() => navigate("alarms")}><Bell />{alarmCopy.title}</Button>
            </nav>
            {!alarmView && activeLayout && <Button variant="ghost" onClick={() => navigate("studio")}>{activeLayout.name}</Button>}
          </div>
        </div>
        )}

        {alarmView && preferences.notifications === "ask" && (
          <NotificationSettings copy={notificationCopy} preference={preferences.notifications} prompt
            onChange={(notifications) => updatePreferences({ notifications })} />
        )}
        {alarmView && <AlarmsPage alarms={alarms} workouts={library} copy={copy} words={alarmCopy} locale={appearance.language} animation={displayOptions.animation}
          onSave={saveAlarm}
          onDelete={(id) => {
            updatePreferences((current) => ({ alarms: current.alarms.filter((alarm) => alarm.id !== id) }));
            dismissAlarm(id);
          }}
          onToggle={(id, enabled) => {
            const alarm = currentPreferences.current.alarms.find((entry) => entry.id === id);
            if (alarm) saveAlarm({ ...alarm, enabled, snoozeAt: undefined });
          }} />}

        {page === "timer" && <>
        {activeLayout ? (
          <section className="custom-timer" aria-label={timerTitle} data-stage={stage}>
            {timerTop}
            <CustomTimerGrid widgets={activeLayout.widgets} stage={stage} content={{
              clock: <div className="timer-readout">{clockReadout}{overallReadout}{quickCounter}</div>,
              stage: interval ? <>{stageReadout}{counters}</> : null,
              controls,
              progress: progressBar ? <><span className="widget-caption">{copy.progress}</span>{progressBar}</> : null,
              next: interval && displayOptions.next ? <><span className="widget-caption">{copy.next}</span><strong>{nextLabel}</strong></> : null,
              total: interval ? <><span className="widget-caption">{copy.total}</span><strong>{totalLabel}</strong></> : null,
            }} />
          </section>
        ) : <div className="dashboard" data-laps={fullLayout && mode === "stopwatch" || undefined}>
          <section className="timer-card" aria-label={timerTitle} data-stage={stage}>
            {timerTop}

            <div className="timer-readout">
              {stageReadout}
              {clockReadout}
              {overallReadout}
              {counters}
              {quickCounter}
            </div>
            {progressBar}
            {controls}
          </section>

          {fullLayout && mode === "stopwatch" && (
            <aside className="lap-panel" aria-label={copy.lapTimes}>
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
          )}

          {interval && (fullLayout || displayOptions.next) && (
            <section className="session-summary" aria-label={copy.summary}>
              {fullLayout && <div><span className="section-icon"><Timer size={19} /></span><span>{copy.total}<strong>{totalLabel}</strong></span></div>}
              {displayOptions.next && <div><span className="section-icon"><ArrowRight size={19} /></span><span>{copy.next}<strong>{nextLabel}</strong></span></div>}
            </section>
          )}
        </div>}

        <footer className="shortcuts" aria-label={copy.shortcuts}>
          <span><kbd>Space</kbd> {copy.startPause}</span><span><kbd>R</kbd> {copy.reset}</span><span><kbd>F</kbd> {copy.fullscreen}</span>
        </footer>
        </>}
      </main>
    </div>
  );
}
