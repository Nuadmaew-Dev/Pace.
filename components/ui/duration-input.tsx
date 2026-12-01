import { useState } from "react";
import { Input } from "@/components/ui/input";
import type { Copy } from "@/lib/copy";

export function DurationInput({ id, label, units, value, max, disabled, invalid, onChange }: {
  id?: string;
  label: string;
  units: Copy["units"];
  value: number;
  max: number;
  disabled?: boolean;
  invalid?: boolean;
  onChange: (seconds: number) => void;
}) {
  const [draft, setDraft] = useState<{ unit: number; text: string } | null>(null);
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;
  const parts = [
    { unit: 60, label: units.minute, shortLabel: units.minuteShort, value: minutes, max: Math.floor(max / 60), other: seconds },
    { unit: 1, label: units.second, shortLabel: units.secondShort, value: seconds, max: 59, other: minutes * 60 },
  ];

  return (
    <div className="duration-input" role="group" aria-label={label} data-invalid={invalid || undefined}>
      {parts.map((part) => (
        <div className="duration-part" key={part.unit}>
          <Input id={part.unit === 60 ? id : undefined} type="number" inputMode="numeric" min={0} max={part.max} step={1}
            aria-label={`${label} (${part.label})`} aria-invalid={invalid || undefined} disabled={disabled}
            value={draft?.unit === part.unit ? draft.text : String(part.value).padStart(2, "0")}
            onFocus={(event) => event.currentTarget.select()}
            onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
            onBlur={() => setDraft(null)}
            onChange={(event) => {
              const { value: text, valueAsNumber } = event.currentTarget;
              const number = Math.trunc(valueAsNumber || 0);
              const adjusted = Math.min(part.max, Math.max(0, number));
              const requested = part.other + adjusted * part.unit;
              const next = Math.min(max, requested);
              const shown = part.unit === 60 ? Math.floor(next / 60) : next % 60;
              setDraft({ unit: part.unit, text: shown === number ? text : String(shown) });
              onChange(next);
            }} />
          <span aria-hidden="true">{part.shortLabel}</span>
        </div>
      ))}
    </div>
  );
}
