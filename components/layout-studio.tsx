import { arrayMove } from "@dnd-kit/sortable";
import { AlignLeft, LayoutGrid, Lock, Trash2, Unlock } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { SortableTimeline, SortableTimelineItem } from "@/components/sortable-timeline";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { Copy } from "@/lib/copy";
import { layouts, type Display } from "@/lib/device-preferences";
import { baseWidgets, requiredWidget, type LayoutWidget, type SavedLayout, type WidgetId } from "@/lib/layout-studio";
import type { PagesCopy } from "@/lib/pages-copy";

function widgetStyle(widget: LayoutWidget): CSSProperties {
  return { "--widget-width": widget.width, "--narrow-span": Math.min(widget.width, 2), "--widget-height": widget.height } as CSSProperties;
}

export function CustomTimerGrid({ widgets, content, stage }: {
  widgets: LayoutWidget[]; content: Partial<Record<WidgetId, ReactNode>>; stage: string;
}) {
  return (
    <div className="custom-grid custom-timer-grid" data-stage={stage}>
      {widgets.filter((widget) => widget.visible && content[widget.id] != null).map((widget) => (
        <section key={widget.id} className="custom-tile" data-widget={widget.id} style={widgetStyle(widget)}>{content[widget.id]}</section>
      ))}
    </div>
  );
}

function PreviewValue({ id, copy }: { id: WidgetId; copy: Copy }) {
  if (id === "clock") return <strong className="sample-clock">05:30<small>.000</small></strong>;
  if (id === "stage") return <><strong>{copy.phase.work}</strong><small>{copy.round} 2 / 6</small></>;
  if (id === "controls") return <div className="sample-controls"><span>{copy.reset}</span><span>{copy.pause}</span><span>{copy.skip}</span></div>;
  if (id === "progress") return <span className="sample-progress"><span /></span>;
  return <strong>{id === "next" ? `${copy.phase.rest} · 00:30` : "12:00"}</strong>;
}

export function LayoutStudio({ entries, activeId, builtIn, copy, words, onSave, onApply, onDelete }: {
  entries: SavedLayout[]; activeId: string | null; builtIn: Display["layout"]; copy: Copy; words: PagesCopy;
  onSave: (layout: SavedLayout) => void; onApply: (id: string | null) => void; onDelete: (id: string) => void;
}) {
  const [draft, setDraft] = useState<{ id?: string; name: string; widgets: LayoutWidget[] }>(() =>
    entries.find((entry) => entry.id === activeId) ?? { name: "", widgets: baseWidgets(builtIn) });
  const [locked, setLocked] = useState(false);
  const [base, setBase] = useState(builtIn);
  const name = draft.name.trim();
  const duplicate = entries.some((entry) => entry.id !== draft.id && entry.name.toLowerCase() === name.toLowerCase());

  function changeWidget(id: WidgetId, changes: Partial<LayoutWidget>) {
    if (locked) return;
    setDraft((current) => ({ ...current, widgets: current.widgets.map((widget) => widget.id === id ? { ...widget, ...changes } : widget) }));
  }

  function store(apply: boolean) {
    if (!name || duplicate) return;
    const entry = { id: draft.id ?? crypto.randomUUID(), name, widgets: draft.widgets };
    onSave(entry);
    setDraft(entry);
    if (apply) onApply(entry.id);
  }

  return (
    <>
      <div className="feature-heading"><div><h1>{words.studio}</h1><p>{words.studioIntro}</p></div>
        <Button variant="outline" onClick={() => onApply(null)}>{words.builtIn}</Button>
      </div>
      <div className="feature-split studio-split">
        <section className="feature-panel workout-browser" aria-label={words.savedLayouts}>
          <h2>{words.savedLayouts}</h2>
          <Button className="feature-wide" variant="outline" onClick={() => {
            setDraft({ name: "", widgets: baseWidgets(base) });
            setLocked(false);
          }}><LayoutGrid />{words.newLayout}</Button>
          {!entries.length && <p className="feature-empty">{words.noLayouts}</p>}
          <ul className="feature-list">
            {entries.map((entry) => (
              <li className="saved-layout-row" key={entry.id}>
                <Button variant="ghost" className="feature-choice" aria-pressed={draft.id === entry.id} onClick={() => {
                  setDraft(entry);
                  setLocked(false);
                }}>
                  <LayoutGrid /><span><strong>{entry.name}</strong>{activeId === entry.id && <small>{words.activeLayout}</small>}</span>
                </Button>
                <ConfirmAction trigger={<Button variant="ghost" size="icon" aria-label={`${copy.remove} ${entry.name}`}><Trash2 /></Button>}
                  title={words.layoutRemove} description={words.layoutRemoveNote} cancel={copy.cancel} confirm={copy.remove} onConfirm={() => {
                    onDelete(entry.id);
                    if (draft.id === entry.id) setDraft({ name: "", widgets: baseWidgets(base) });
                  }} />
              </li>
            ))}
          </ul>
        </section>
        <section className="feature-panel studio-panel">
          <div className="studio-bar">
          <div className="studio-toolbar">
            <Input className="feature-input" aria-label={words.layoutName} placeholder={words.layoutName} maxLength={48}
              value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            <Select disabled={locked} value="" onValueChange={(value: Display["layout"] | string) => {
              const preset = value as Display["layout"];
              setBase(preset);
              setDraft({ ...draft, widgets: baseWidgets(preset) });
            }}>
              <SelectTrigger aria-label={words.startFrom}><AlignLeft size={15} /><SelectValue placeholder={words.startFrom} /></SelectTrigger>
              <SelectContent>{layouts.map((layout) => <SelectItem key={layout} value={layout}>{copy[layout]}</SelectItem>)}</SelectContent>
            </Select>
            <Button variant="outline" aria-pressed={locked} onClick={() => setLocked(!locked)}>
              {locked ? <Lock /> : <Unlock />}{locked ? words.unlockLayout : words.lockLayout}
            </Button>
          </div>
          {duplicate && <p className="feature-notice" role="status">{words.duplicateLayout}</p>}
          <div className="feature-actions studio-actions">
            <Button variant="outline" disabled={!name || duplicate} onClick={() => store(false)}>{draft.id ? words.saveChanges : words.saveLayout}</Button>
            <Button disabled={!name || duplicate} onClick={() => store(true)}>{words.useLayout}</Button>
          </div>
          </div>
          {locked ? (
            <CustomTimerGrid widgets={draft.widgets} stage="prep"
              content={Object.fromEntries(draft.widgets.map(({ id }) => [id, <PreviewValue key={id} id={id} copy={copy} />]))} />
          ) : (
            <SortableTimeline grid items={draft.widgets} copy={copy} locked={false} label={(widget) => words.widgets[widget.id]}
              onChange={(widgets) => setDraft((current) => ({ ...current, widgets }))}>
              <ol className="custom-grid studio-grid" aria-label={copy.displayPreview}>
                {draft.widgets.map((widget, index) => {
                  const label = words.widgets[widget.id];
                  return (
                    <SortableTimelineItem id={widget.id} key={widget.id} label={words.dragBlock(label)} className="custom-tile studio-tile"
                      locked={false} style={widgetStyle(widget)}>{(handle) => (
                      <>
                        <div className="studio-tile-head">{handle}<strong>{label}</strong>
                          {!requiredWidget(widget.id) && <Switch aria-label={`${words.showWidget} · ${label}`} checked={widget.visible}
                            onCheckedChange={(visible) => changeWidget(widget.id, { visible })} />}</div>
                        <div className="studio-sample" data-visible={widget.visible}><PreviewValue id={widget.id} copy={copy} /></div>
                        <div className="studio-resize">
                          {(["width", "height"] as const).map((dimension) => (
                            <Select key={dimension} value={String(widget[dimension])}
                              onValueChange={(value) => changeWidget(widget.id, { [dimension]: Number(value) })}>
                              <SelectTrigger aria-label={`${words[dimension]} · ${label}`}><SelectValue /></SelectTrigger>
                              <SelectContent>{(dimension === "width" ? [1, 2, 3, 4] : [1, 2]).map((size) =>
                                <SelectItem key={size} value={String(size)}>{words[dimension]} {size}</SelectItem>)}</SelectContent>
                            </Select>
                          ))}
                        </div>
                        <div className="studio-move">
                          <Button variant="ghost" disabled={index === 0} aria-label={`${words.moveBefore} · ${label}`}
                            onClick={() => setDraft({ ...draft, widgets: arrayMove(draft.widgets, index, index - 1) })}>←</Button>
                          <Button variant="ghost" disabled={index === draft.widgets.length - 1} aria-label={`${words.moveAfter} · ${label}`}
                            onClick={() => setDraft({ ...draft, widgets: arrayMove(draft.widgets, index, index + 1) })}>→</Button>
                        </div>
                      </>
                    )}</SortableTimelineItem>
                  );
                })}
              </ol>
            </SortableTimeline>
          )}
        </section>
      </div>
    </>
  );
}
