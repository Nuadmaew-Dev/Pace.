import { AlignLeft, LayoutGrid, Lock, Trash2, Unlock } from "lucide-react";
import { useState } from "react";
import { CustomTimerGrid, LayoutBoard } from "@/components/layout-board";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Copy } from "@/lib/copy";
import { layouts, type Display } from "@/lib/device-preferences";
import { baseWidgets, layoutReady, type LayoutWidget, type SavedLayout, type WidgetId } from "@/lib/layout-studio";
import type { PagesCopy } from "@/lib/pages-copy";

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

  const ready = layoutReady(draft.widgets);
  const sample = Object.fromEntries(draft.widgets.map(({ id }) => [id, <PreviewValue key={id} id={id} copy={copy} />]));

  function store(apply: boolean) {
    if (!name || duplicate || (apply && !ready)) return;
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
          {!ready && <p className="feature-notice" role="status">{words.needsTimerBlocks}</p>}
          <div className="feature-actions studio-actions">
            <Button variant="outline" disabled={!name || duplicate} onClick={() => store(false)}>{draft.id ? words.saveChanges : words.saveLayout}</Button>
            <Button disabled={!name || duplicate || !ready} onClick={() => store(true)}>{words.useLayout}</Button>
          </div>
          </div>
          {locked ? (
            <CustomTimerGrid widgets={draft.widgets} stage="prep" content={sample} />
          ) : (
            <LayoutBoard widgets={draft.widgets} content={sample} copy={copy} words={words}
              onChange={(widgets) => setDraft((current) => ({ ...current, widgets }))} />
          )}
        </section>
      </div>
    </>
  );
}
