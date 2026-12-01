"use client";

import { Dumbbell, Hourglass, Layers3, Minus, Plus, Settings2, Timer, X, Zap } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { TimelineEditor } from "@/components/timeline-editor";
import { Button } from "@/components/ui/button";
import { DurationInput } from "@/components/ui/duration-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { WorkoutLibrary } from "@/components/workout-library";
import type { Copy } from "@/lib/copy";
import { boundedSetting, limits, presets } from "@/lib/timing";
import type { SavedWorkout, TemplateWorkout, Workout } from "@/lib/workout-library";

const fields = [
  { key: "prep", icon: Hourglass, step: 5 },
  { key: "work", icon: Zap, step: 5 },
  { key: "rest", icon: Timer, step: 5 },
  { key: "rounds", icon: Layers3, step: 1 },
] as const;

function SettingRow({ field, copy, value, disabled, onChange }: {
  field: typeof fields[number];
  copy: Copy;
  value: number;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [min, max] = limits[field.key];
  const Icon = field.icon;
  const label = field.key === "rounds" ? copy.rounds : copy.phase[field.key];
  return (
    <div className="setting-row">
      <Label htmlFor={id}><Icon size={17} />{label}</Label>
      <div className="stepper">
        <Button size="icon" variant="ghost" aria-label={copy.decrease(label)} disabled={disabled || value <= min} onClick={() => onChange(value - field.step)}><Minus /></Button>
        {field.key !== "rounds" ? <DurationInput id={id} label={label} units={copy.units} value={value} max={max} disabled={disabled} onChange={onChange} /> : (
          <div className="stepper-value">
            <Input id={id} type="number" min={min} max={max} step={1} value={draft ?? value} disabled={disabled}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
              onBlur={(event) => {
                if (draft !== null) onChange(event.currentTarget.valueAsNumber);
                setDraft(null);
              }} />
            <span aria-hidden="true">{copy.round.toLowerCase()}</span>
          </div>
        )}
        <Button size="icon" variant="ghost" aria-label={copy.increase(label)} disabled={disabled || value >= max} onClick={() => onChange(value + field.step)}><Plus /></Button>
      </div>
    </div>
  );
}

export function WorkoutSetup({ workout, copy, locked, canSave, activeId, library, inline, showLibrary = true, onChange, onLoad, onSave, onDelete, onImport }: {
  workout: Workout; copy: Copy; locked: boolean; canSave: boolean; activeId?: string; library: SavedWorkout[]; inline?: boolean; showLibrary?: boolean;
  onChange: (changes: Partial<Workout>) => void; onSave: (name: string) => void; onDelete: (id: string) => void;
  onImport: (entries: TemplateWorkout[]) => void;
  onLoad?: (entry: SavedWorkout) => void;
}) {
  const { settings, intervalStyle, timeline } = workout;
  const advanced = intervalStyle === "advanced";
  const activePreset = presets.find((preset) => fields.every(({ key }) => preset.settings[key] === settings[key]))?.name;

  return (
    <>
      <div className="panel-section">
        {inline && <div className="panel-heading"><span className="section-icon"><Settings2 size={19} /></span><h2>{copy.workoutSetup}</h2></div>}
        {showLibrary && <WorkoutLibrary entries={library} copy={copy} locked={locked} canSave={canSave} onSave={onSave}
          onLoad={(entry) => onLoad ? onLoad(entry) : onChange(entry.workout)} onDelete={onDelete} onImport={onImport} />}
        <div className="mode-switch interval-style" role="group" aria-label={copy.intervalStyle}>
          <Button variant="ghost" aria-pressed={!advanced} disabled={locked} onClick={() => advanced && onChange({ intervalStyle: "short" })}>{copy.short}</Button>
          <Button variant="ghost" aria-pressed={advanced} disabled={locked} onClick={() => !advanced && onChange({ intervalStyle: "advanced" })}>{copy.advanced}</Button>
        </div>
        {locked && <p className="settings-hint">{copy.unlockSetup}</p>}
        {advanced ? (
          <TimelineEditor items={timeline} locked={locked} activeId={activeId} copy={copy} onChange={(items) => onChange({ timeline: items })} />
        ) : (
          <div className="settings-list">
            {fields.map((field) => <SettingRow key={field.key} field={field} copy={copy} value={settings[field.key]} disabled={locked}
              onChange={(value) => onChange({ settings: { ...settings, [field.key]: boundedSetting(field.key, value, settings[field.key]) } })} />)}
          </div>
        )}
      </div>
      {!advanced && <div className="panel-section preset-section">
        <div className="panel-heading"><span className="section-icon"><Dumbbell size={19} /></span><h2>{copy.presets}</h2></div>
        <div className="preset-list">
          {presets.map((preset) => (
            <Button key={preset.name} variant="outline" disabled={locked} aria-pressed={activePreset === preset.name} onClick={() => onChange({ settings: { ...preset.settings } })}>
              <strong>{preset.name}</strong><span>{preset.settings.work} / {preset.settings.rest} {copy.units.secondShort}</span>
            </Button>
          ))}
        </div>
      </div>}
    </>
  );
}

export function WorkoutSetupDrawer({ copy, description, children }: { copy: Copy; description: string; children: ReactNode }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button className="setup-trigger" variant="outline"><Settings2 />{copy.setupTime}</Button>
      </SheetTrigger>
      <SheetContent onEscapeKeyDown={(event) => { if (document.querySelector("[data-timeline-dragging]")) event.preventDefault(); }}>
        <div className="setup-drawer-heading">
          <span className="section-icon"><Settings2 size={19} /></span>
          <div><SheetTitle>{copy.setupTime}</SheetTitle><SheetDescription>{description}</SheetDescription></div>
          <SheetClose asChild><Button size="icon" variant="ghost" aria-label={copy.closeSetup}><X /></Button></SheetClose>
        </div>
        <div className="setup-drawer-body">{children}</div>
        <div className="setup-drawer-footer"><SheetClose asChild><Button>{copy.done}</Button></SheetClose></div>
      </SheetContent>
    </Sheet>
  );
}
