import { Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Copy } from "@/lib/copy";
import { cueKinds, cueTones, type Cue, type CueKind, type Cues } from "@/lib/device-preferences";

export function SoundSettings({ value, copy, onChange, onPreview }: {
  value: Cues; copy: Copy; onChange: (value: Cues) => void; onPreview: (kind: CueKind) => void;
}) {
  return (
    <div className="cue-settings">
      {cueKinds.map((kind) => {
        const name = kind === "complete" ? copy.finished : copy.phase[kind];
        return (
          <fieldset key={kind} className="cue-field">
            <legend>{name}</legend>
            <div className="cue-controls">
              <Select value={value[kind].tone} onValueChange={(tone) => onChange({ ...value, [kind]: { ...value[kind], tone: tone as Cue["tone"] } })}>
                <SelectTrigger aria-label={`${name} · ${copy.tone}`}><SelectValue /></SelectTrigger>
                <SelectContent className="z-[70]">{cueTones.map((tone) => <SelectItem key={tone} value={tone}>{copy[tone]}</SelectItem>)}</SelectContent>
              </Select>
              <Button size="icon" variant="outline" title={copy.previewSound} aria-label={`${name} · ${copy.previewSound}`}
                disabled={value[kind].tone === "silent" || value[kind].volume === 0} onClick={() => onPreview(kind)}><Volume2 /></Button>
            </div>
            <div className="range-field">
              <Input type="range" aria-label={`${name} · ${copy.volume}`} min={0} max={100} step={5} value={value[kind].volume}
                disabled={value[kind].tone === "silent"} onChange={(event) => onChange({ ...value, [kind]: { ...value[kind], volume: event.target.valueAsNumber } })} />
              <span>{value[kind].volume}%</span>
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
