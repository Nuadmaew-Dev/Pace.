import { ArrowDown, ArrowUp, Copy as CopyIcon, Plus, Repeat2, Trash2 } from "lucide-react";
import { arrayMove } from "@dnd-kit/sortable";
import { useEffect, useRef, useState } from "react";
import { SortableTimeline, SortableTimelineItem } from "@/components/sortable-timeline";
import { Button } from "@/components/ui/button";
import { DurationInput } from "@/components/ui/duration-input";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatTime, maxRepeats, maxTimelineSeconds, parseDuration, phaseKinds, type PhaseKind, type TimelineItem, type TimelineRow } from "@/lib/timing";
import type { Copy } from "@/lib/copy";

function newStage(kind: PhaseKind = "work", duration = "01:00"): TimelineRow {
  return { id: crypto.randomUUID(), title: "", kind, duration };
}

function insertAfter<T>(items: T[], index: number, item: T) {
  return [...items.slice(0, index + 1), item, ...items.slice(index + 1)];
}

function copyStage(row: TimelineRow): TimelineRow {
  return { ...row, id: crypto.randomUUID() };
}

function copyItem(item: TimelineItem): TimelineItem {
  return item.kind === "group"
    ? { ...item, id: crypto.randomUUID(), rows: item.rows.map(copyStage) }
    : copyStage(item);
}

type ItemActions = {
  copy: Copy; number: number | string; locked: boolean; first: boolean; last: boolean; only: boolean;
  onMove: (direction: -1 | 1) => void; onDuplicate: () => void; onRemove: () => void;
};

function ItemControls({ copy, number, locked, first, last, only, group, onMove, onDuplicate, onRemove }: ItemActions & { group?: boolean }) {
  return (
    <>
      <Button size="icon" variant="ghost" aria-label={copy.stageUp(number)} title={copy.moveUp} disabled={locked || first} onClick={() => onMove(-1)}><ArrowUp /></Button>
      <Button size="icon" variant="ghost" aria-label={copy.stageDown(number)} title={copy.moveDown} disabled={locked || last} onClick={() => onMove(1)}><ArrowDown /></Button>
      <Button size="icon" variant="ghost" aria-label={group ? copy.duplicateGroup(number) : copy.duplicateStage(number)}
        title={copy.duplicate} disabled={locked} onClick={onDuplicate}><CopyIcon /></Button>
      <Button size="icon" variant="ghost" aria-label={copy.stageRemove(number)} title={copy.removeStage} disabled={locked || only} onClick={onRemove}><Trash2 /></Button>
    </>
  );
}

function StageRow({ row, active, onEdit, ...actions }: ItemActions & {
  row: TimelineRow; active: boolean; onEdit: (update: TimelineRow) => void;
}) {
  const { copy, locked, number } = actions;
  const seconds = parseDuration(row.duration);
  return (
    <SortableTimelineItem id={row.id} className="timeline-row" label={copy.dragStage(number)} active={active} locked={locked}>{(handle) => (
      <>
      <div className="timeline-row-top">
        <span className="timeline-index" aria-label={`${copy.stage} ${number}`}>{number}</span>
        <Input aria-label={copy.stageName(number)} maxLength={60} value={row.title} placeholder={copy.phase[row.kind]} disabled={locked}
          onChange={(event) => onEdit({ ...row, title: event.target.value })} />
        {handle}
        <ItemControls {...actions} />
      </div>
      <div className="timeline-row-fields">
        <Select value={row.kind} disabled={locked} onValueChange={(kind) => onEdit({ ...row, kind: kind as PhaseKind })}>
          <SelectTrigger className="timeline-kind" aria-label={copy.stageType(number)}><SelectValue /></SelectTrigger>
          <SelectContent className="z-[70]">{phaseKinds.map((kind) => <SelectItem key={kind} value={kind}>{copy.phase[kind]}</SelectItem>)}</SelectContent>
        </Select>
        <DurationInput label={copy.stageTime(number)} units={copy.units} value={seconds ?? 0} max={maxTimelineSeconds} invalid={seconds === null} disabled={locked}
          onChange={(value) => onEdit({ ...row, duration: formatTime(value * 1000) })} />
      </div>
      </>
    )}</SortableTimelineItem>
  );
}

function RepeatCount({ value, label, locked, onChange }: {
  value: number; label: string; locked: boolean; onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <label className="repeat-count">
      {label}
      <Input type="number" min={1} max={maxRepeats} disabled={locked} value={draft ?? value}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
        onBlur={(event) => {
          const count = event.currentTarget.valueAsNumber;
          if (Number.isFinite(count)) onChange(Math.max(1, Math.min(maxRepeats, Math.trunc(count))));
          setDraft(null);
        }} />
    </label>
  );
}

export function TimelineEditor({ items, locked, activeId, copy, onChange }: {
  items: TimelineItem[]; locked: boolean; activeId?: string; copy: Copy; onChange: (items: TimelineItem[]) => void;
}) {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const container = list.current;
    const row = container?.querySelector('[aria-current="step"]');
    if (!container || !row) return;
    const viewport = container.getBoundingClientRect();
    const active = row.getBoundingClientRect();
    if (active.top < viewport.top) container.scrollTop += active.top - viewport.top;
    else if (active.bottom > viewport.bottom) container.scrollTop += active.bottom - viewport.bottom;
  }, [activeId]);

  function replace(index: number, item: TimelineItem) {
    onChange(items.map((entry, position) => position === index ? item : entry));
  }

  return (
    <section className="timeline-section" aria-label={copy.timeline}>
      <p className="timeline-help">{copy.timelineHelp}</p>
      <SortableTimeline items={items} locked={locked} copy={copy} onChange={onChange}
        label={(item) => item.kind === "group" ? copy.repeatGroup : item.title || copy.phase[item.kind]}>
      <ol className="timeline-list" ref={list}>
        {items.map((item, index) => {
          const number = index + 1;
          const actions = {
            copy, number, locked, first: index === 0, last: index === items.length - 1, only: items.length === 1,
            onMove: (direction: -1 | 1) => onChange(arrayMove(items, index, index + direction)),
            onDuplicate: () => onChange(insertAfter(items, index, copyItem(item))),
            onRemove: () => onChange(items.filter((_, position) => position !== index)),
          };
          if (item.kind !== "group") return <StageRow key={item.id} row={item} active={item.id === activeId} {...actions} onEdit={(row) => replace(index, row)} />;
          return (
            <SortableTimelineItem key={item.id} id={item.id} className="repeat-group" label={copy.dragGroup(number)}
              groupName={`${copy.repeatGroup} ${number}`} locked={locked}>{(handle) => (
              <>
              <div className="timeline-row-top"><span className="timeline-index"><Repeat2 size={14} /></span><strong>{copy.repeatGroup}</strong>{handle}<ItemControls {...actions} group /></div>
              <RepeatCount value={item.repeat} label={copy.repeats} locked={locked} onChange={(repeat) => replace(index, { ...item, repeat })} />
              <SortableTimeline items={item.rows} locked={locked} copy={copy} onChange={(rows) => replace(index, { ...item, rows })}
                label={(row) => row.title || copy.phase[row.kind]}>
              <ol className="group-stages">
                {item.rows.map((row, rowIndex) => (
                  <StageRow key={row.id} row={row} active={row.id === activeId} copy={copy} number={`${number}.${rowIndex + 1}`} locked={locked}
                    first={rowIndex === 0} last={rowIndex === item.rows.length - 1} only={item.rows.length === 1}
                    onMove={(direction) => replace(index, { ...item, rows: arrayMove(item.rows, rowIndex, rowIndex + direction) })}
                    onDuplicate={() => replace(index, { ...item, rows: insertAfter(item.rows, rowIndex, copyStage(row)) })}
                    onRemove={() => replace(index, { ...item, rows: item.rows.filter((_, position) => position !== rowIndex) })}
                    onEdit={(update) => replace(index, { ...item, rows: item.rows.map((entry) => entry.id === row.id ? update : entry) })} />
                ))}
              </ol>
              </SortableTimeline>
              <Button className="group-add" variant="ghost" disabled={locked} onClick={() => replace(index, { ...item, rows: [...item.rows, newStage()] })}><Plus />{copy.groupStage}</Button>
              </>
            )}</SortableTimelineItem>
          );
        })}
      </ol>
      </SortableTimeline>
      <div className="timeline-actions">
        <Button className="timeline-add" variant="outline" disabled={locked} onClick={() => onChange([...items, newStage()])}><Plus />{copy.addStage}</Button>
        <Button className="timeline-add" variant="outline" disabled={locked} onClick={() => {
          onChange([...items, { id: crypto.randomUUID(), kind: "group", repeat: 2, rows: [newStage("work", "00:20"), newStage("rest", "00:10")] }]);
        }}><Repeat2 />{copy.addGroup}</Button>
      </div>
    </section>
  );
}
