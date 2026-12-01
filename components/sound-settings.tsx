import { Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import type { Copy } from "@/lib/copy";
import { cueKinds, cueTones, cueWaves, customCueControls, type Cue, type CueKind, type Cues, type CustomCue } from "@/lib/device-preferences";

const controls = ["frequency", "duration", "repeats"] as const;

export function SoundSettings({ value, copy, onChange, onPreview }: {
  value: Cues; copy: Copy; onChange: (value: Cues) => void; onPreview: (kind: CueKind) => void;
}) {
  return (
    <div className="cue-settings">
      {cueKinds.map((kind) => {
        const name = kind === "complete" ? copy.finished : copy.phase[kind];
        const cue = value[kind];
        function update(changes: Partial<Cue>) {
          onChange({ ...value, [kind]: { ...cue, ...changes } });
        }
        function updateCustom(changes: Partial<CustomCue>) {
          update({ custom: { ...cue.custom, ...changes } });
        }
        return (
          <fieldset key={kind} className="cue-field">
            <legend>{name}</legend>
            <div className="cue-controls">
              <Select value={cue.tone} onValueChange={(tone) => update({ tone: tone as Cue["tone"] })}>
                <SelectTrigger aria-label={`${name} · ${copy.tone}`}><SelectValue /></SelectTrigger>
                <SelectContent className="z-[70]">{cueTones.map((tone) => <SelectItem key={tone} value={tone}>{copy[tone]}</SelectItem>)}</SelectContent>
              </Select>
              <Button size="icon" variant="outline" title={copy.previewSound} aria-label={`${name} · ${copy.previewSound}`}
                disabled={cue.tone === "silent" || cue.volume === 0} onClick={() => onPreview(kind)}><Volume2 /></Button>
            </div>
            <div className="range-field">
              <Slider label={`${name} · ${copy.volume}`} min={0} max={100} step={5} value={[cue.volume]}
                disabled={cue.tone === "silent"} onValueChange={([volume]) => update({ volume })} />
              <span>{cue.volume}%</span>
            </div>
            {cue.tone === "custom" && <div className="custom-cue">
              <div className="custom-cue-setting">
                <span>{copy.wave}</span>
                <Select value={cue.custom.wave} onValueChange={(wave) => updateCustom({ wave: wave as CustomCue["wave"] })}>
                  <SelectTrigger aria-label={`${name} · ${copy.wave}`}><SelectValue /></SelectTrigger>
                  <SelectContent className="z-[70]">{cueWaves.map((wave) => <SelectItem key={wave} value={wave}>{copy[wave]}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {controls.map((key) => {
                const label = copy.customCue[key];
                const unit = key === "frequency" ? " Hz" : key === "duration" ? " ms" : "";
                return <div className="custom-cue-setting" key={key}>
                  <div><span>{label}</span><span>{cue.custom[key]}{unit}</span></div>
                  <Slider label={`${name} · ${label}`} {...customCueControls[key]} value={[cue.custom[key]]}
                    onValueChange={([number]) => updateCustom({ [key]: number })} />
                </div>;
              })}
            </div>}
          </fieldset>
        );
      })}
    </div>
  );
}
