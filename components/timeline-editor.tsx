import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { DurationInput } from "@/components/ui/duration-input";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatTime, maxTimelineSeconds, parseDuration, phaseLabels, type PhaseKind, type TimelineRow } from "@/lib/timing";

export function TimelineEditor({ rows, locked, activeIndex, onChange }: {
  rows: TimelineRow[];
  locked: boolean;
  activeIndex: number;
  onChange: (rows: TimelineRow[]) => void;
}) {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const container = list.current;
    const row = container?.children[activeIndex] as HTMLElement | undefined;
    if (!container || !row) return;
    const bottom = row.offsetTop + row.offsetHeight - container.clientHeight;
    container.scrollTop = Math.min(row.offsetTop, Math.max(bottom, container.scrollTop));
  }, [activeIndex]);

  function edit(index: number, change: Partial<Omit<TimelineRow, "id">>) {
    onChange(rows.map((row, position) => position === index ? { ...row, ...change } : row));
  }

  function move(index: number, direction: -1 | 1) {
    const next = [...rows];
    const target = index + direction;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <section className="timeline-section" aria-label="ไทม์ไลน์การฝึก">
      <p className="timeline-help">ตั้งนาทีและวินาทีแยกกัน แต่ละช่วงอย่างน้อย 1 วินาที</p>
      <ol className="timeline-list" ref={list}>
        {rows.map((row, index) => {
          const label = `ช่วงที่ ${index + 1}`;
          const seconds = parseDuration(row.duration);
          return (
            <li key={row.id} className="timeline-row" aria-current={index === activeIndex ? "step" : undefined}>
              <div className="timeline-row-top">
                <span className="timeline-index" aria-label={label}>{index + 1}</span>
                <Input aria-label={`ชื่อ${label}`} maxLength={60} value={row.title} placeholder={phaseLabels[row.kind]} disabled={locked}
                  onChange={(event) => edit(index, { title: event.target.value })} />
                <Button size="icon" variant="ghost" aria-label={`เลื่อน${label}ขึ้น`} title="เลื่อนขึ้น" disabled={locked || index === 0} onClick={() => move(index, -1)}><ArrowUp /></Button>
                <Button size="icon" variant="ghost" aria-label={`เลื่อน${label}ลง`} title="เลื่อนลง" disabled={locked || index === rows.length - 1} onClick={() => move(index, 1)}><ArrowDown /></Button>
                <Button size="icon" variant="ghost" aria-label={`ลบ${label}`} title="ลบช่วง" disabled={locked || rows.length === 1} onClick={() => onChange(rows.filter((_, position) => position !== index))}><Trash2 /></Button>
              </div>
              <div className="timeline-row-fields">
                <Select value={row.kind} disabled={locked} onValueChange={(kind) => edit(index, { kind: kind as PhaseKind })}>
                  <SelectTrigger className="timeline-kind" aria-label={`ประเภท${label}`}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(phaseLabels).map(([kind, name]) => <SelectItem key={kind} value={kind}>{name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <DurationInput label={`เวลา${label}`} value={seconds ?? 0} max={maxTimelineSeconds} invalid={seconds === null} disabled={locked}
                  onChange={(value) => edit(index, { duration: formatTime(value * 1000) })} />
              </div>
            </li>
          );
        })}
      </ol>
      <Button className="timeline-add" variant="outline" disabled={locked} onClick={() => {
        onChange([...rows, { id: crypto.randomUUID(), title: "", kind: "work", duration: "01:00" }]);
      }}><Plus />เพิ่มช่วง</Button>
    </section>
  );
}
