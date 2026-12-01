import { Settings2 } from "lucide-react";
import { useId, useState } from "react";
import { DurationInput } from "@/components/ui/duration-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { Copy } from "@/lib/copy";
import type { QuickCopy, QuickMode, QuickSettings } from "@/lib/quick-timers";
import { maxRepeats, maxTimelineSeconds } from "@/lib/timing";

export function QuickTimerSetup({ mode, settings, copy, words, locked, inline, onChange }: {
  mode: QuickMode; settings: QuickSettings; copy: Copy; words: QuickCopy; locked: boolean; inline?: boolean;
  onChange: (changes: Partial<QuickSettings>) => void;
}) {
  const id = useId();
  const [roundDraft, setRoundDraft] = useState<string | null>(null);
  const label = mode === "emom" ? copy.rounds : words.duration;
  return (
    <div className="panel-section">
      {inline && <div className="panel-heading"><span className="section-icon"><Settings2 size={19} /></span><h2>{words[mode]}</h2></div>}
      {locked && <p className="settings-hint">{copy.unlockSetup}</p>}
      <div className="settings-list">
        <div className="setting-row">
          <Label htmlFor={id}>{label}</Label>
          {mode === "emom" ? (
            <Input id={id} className="quick-round-input" type="number" min={1} max={maxRepeats} step={1} disabled={locked}
              value={roundDraft ?? settings.emom} onChange={(event) => setRoundDraft(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
              onBlur={(event) => {
                const rounds = event.currentTarget.valueAsNumber;
                if (Number.isFinite(rounds)) onChange({ emom: rounds });
                setRoundDraft(null);
              }} />
          ) : (
            <DurationInput id={id} label={label} units={copy.units} value={settings[mode]}
              max={maxTimelineSeconds} disabled={locked} onChange={(seconds) => onChange({ [mode]: seconds })} />
          )}
        </div>
        {mode === "countdown" && <div className="setting-row">
          <Label htmlFor={`${id}-overtime`}>{words.allowOvertime}</Label>
          <Switch id={`${id}-overtime`} checked={settings.overtime} disabled={locked}
            onCheckedChange={(overtime) => onChange({ overtime })} />
        </div>}
      </div>
    </div>
  );
}
