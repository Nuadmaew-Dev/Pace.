import { useEffect, useState, type CSSProperties } from "react";
import { CountingClock } from "@/components/counting-clock";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import type { Copy } from "@/lib/copy";
import { animations, defaultDisplay, layouts, type Display } from "@/lib/device-preferences";
import { formatTime } from "@/lib/timing";

function DisplayPreview({ value, copy }: { value: Display; copy: Copy }) {
  const [seconds, setSeconds] = useState(28);
  useEffect(() => {
    const timer = window.setInterval(() => setSeconds((previous) => previous > 1 ? previous - 1 : 28), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <section className="display-preview" aria-label={copy.displayPreview} data-preview-layout={value.layout}
      style={{ "--digit-scale": value.size === "auto" ? 1 : value.size / 100 } as CSSProperties}>
      <span>{copy.displayPreview}</span>
      <CountingClock time={formatTime(seconds * 1000)} fraction={value.milliseconds ? ".625" : ""} countsDown animation={value.animation} />
      {value.rounds && <span>{copy.round} 2 / 6</span>}
      {value.progress && <Progress className="preview-progress" aria-label={copy.progress} value={((29 - seconds) / 29) * 100} />}
      {value.next && <span>{copy.next} · {copy.phase.rest}</span>}
    </section>
  );
}

export function DisplaySettings({ value, copy, onChange }: { value: Display; copy: Copy; onChange: (value: Display) => void }) {
  const toggles = [
    ["milliseconds", copy.milliseconds], ["progress", copy.colorProgress], ["rounds", copy.roundCounter],
    ["next", copy.nextStage], ["keepAwake", copy.keepAwake],
  ] as const;
  return (
    <div className="display-settings-grid">
      <div className="display-overview">
        <DisplayPreview value={value} copy={copy} />
        <fieldset className="preferences-field display-toggles">
          {toggles.map(([key, name]) => (
            <Label key={key} htmlFor={`display-${key}`}>
              {name}<Switch id={`display-${key}`} checked={value[key]} onCheckedChange={(checked) => onChange({ ...value, [key]: checked })} />
            </Label>
          ))}
        </fieldset>
      </div>
      <div className="display-controls">
        <fieldset className="preferences-field">
          <legend>{copy.layout}</legend>
          <div className="mode-switch preference-options">{layouts.map((layout) => (
            <Button key={layout} variant="ghost" aria-pressed={value.layout === layout} onClick={() => onChange({ ...value, layout })}>{copy[layout]}</Button>
          ))}</div>
        </fieldset>
        <fieldset className="preferences-field">
          <legend>{copy.digits}</legend>
          <div className="mode-switch preference-options">
            <Button variant="ghost" aria-pressed={value.size === "auto"} onClick={() => onChange({ ...value, size: "auto" })}>{copy.auto}</Button>
            <Button variant="ghost" aria-pressed={value.size !== "auto"} onClick={() => { if (value.size === "auto") onChange({ ...value, size: 100 }); }}>{copy.manual}</Button>
          </div>
          {value.size !== "auto" && <div className="range-field">
            <Slider label={copy.digits} min={70} max={140} step={5} value={[value.size]} onValueChange={([size]) => onChange({ ...value, size })} />
            <span>{value.size}%</span>
          </div>}
        </fieldset>
        <fieldset className="preferences-field">
          <legend>{copy.animation}</legend>
          <div className="mode-switch preference-options">{animations.map((animation) => (
            <Button key={animation} variant="ghost" aria-pressed={value.animation === animation} onClick={() => onChange({ ...value, animation })}>{copy[animation]}</Button>
          ))}</div>
        </fieldset>
        <ConfirmAction trigger={<Button className="display-reset" variant="outline">{copy.resetDisplay}</Button>} title={copy.confirmDisplay}
          description={copy.displayResetNote} cancel={copy.cancel} confirm={copy.confirm} onConfirm={() => onChange(defaultDisplay)} />
      </div>
    </div>
  );
}
