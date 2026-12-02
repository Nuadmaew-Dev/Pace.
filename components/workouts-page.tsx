import { Bookmark, CopyPlus, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { WorkoutLibrary } from "@/components/workout-library";
import { WorkoutSetup } from "@/components/workout-setup";
import { WorkoutTemplateActions } from "@/components/workout-template-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Copy } from "@/lib/copy";
import type { PagesCopy } from "@/lib/pages-copy";
import { formatTime, makePlan, makeTimelinePlan } from "@/lib/timing";
import { availableWorkoutName, defaultWorkout, type SavedWorkout, type TemplateWorkout } from "@/lib/workout-library";

const emptyDraft = { name: "", workout: defaultWorkout };

export function WorkoutsPage({ entries, copy, words, locked, canSaveCurrent, onSave, onSaveCurrent, onUse, onDelete, onImport }: {
  entries: SavedWorkout[]; copy: Copy; words: PagesCopy; locked: boolean; canSaveCurrent: boolean;
  onSave: (entry: SavedWorkout) => void; onSaveCurrent: (name: string) => void;
  onUse: (entry: TemplateWorkout) => void; onDelete: (id: string) => void; onImport: (items: TemplateWorkout[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<TemplateWorkout & { id?: string }>(emptyDraft);
  const { workout } = draft;
  const name = draft.name.trim();
  const matches = entries.filter((entry) => entry.name.toLowerCase().includes(query.trim().toLowerCase()));
  const nameTaken = entries.some((entry) => entry.id !== draft.id && entry.name.toLowerCase() === name.toLowerCase());
  const plan = useMemo(() => workout.intervalStyle === "advanced" ? makeTimelinePlan(workout.timeline) : makePlan(workout.settings), [workout]);

  function duplicate(entry: SavedWorkout) {
    const names = new Set(entries.map(({ name }) => name.toLowerCase()));
    const copy = { id: crypto.randomUUID(), name: availableWorkoutName(entry.name, names), workout: structuredClone(entry.workout) };
    onSave(copy);
    setDraft(copy);
  }

  return (
    <>
      <div className="feature-heading">
        <div><h1>{words.workouts}</h1><p>{words.workoutsIntro}</p></div>
        <WorkoutLibrary entries={entries} copy={copy} locked={locked} canSave={canSaveCurrent}
          onSave={onSaveCurrent} onLoad={onUse}
          onDelete={onDelete} />
      </div>
      <WorkoutTemplateActions entries={entries} selected={entries.find(({ id }) => id === draft.id)} copy={copy} onImport={onImport} />
      <div className="feature-split">
        <section className="feature-panel workout-browser" aria-label={copy.library}>
          <div className="search-field"><Search size={16} /><Input value={query} onChange={(event) => setQuery(event.target.value)}
            aria-label={words.search} placeholder={words.search} /></div>
          <Button className="feature-wide" variant="outline" onClick={() => setDraft(emptyDraft)}><Plus />{words.newWorkout}</Button>
          {!matches.length && <p className="feature-empty">{query.trim() ? words.noMatches : copy.noWorkouts}</p>}
          <ul className="feature-list">
            {matches.map((entry) => (
              <li className="workout-row" key={entry.id}>
                <Button className="feature-choice" variant="ghost" aria-pressed={draft.id === entry.id} onClick={() => setDraft(entry)}>
                  <Bookmark /><span><strong>{entry.name}</strong><small>{copy[entry.workout.intervalStyle]}</small></span>
                </Button>
                <Button variant="ghost" size="icon" title={words.duplicateSavedWorkout(entry.name)}
                  aria-label={words.duplicateSavedWorkout(entry.name)} onClick={() => duplicate(entry)}><CopyPlus /></Button>
              </li>
            ))}
          </ul>
        </section>
        <section className="feature-panel workout-editor" aria-label={draft.id ? words.editWorkout : words.newWorkout}>
          <div className="feature-panel-heading">
            <h2>{draft.id ? words.editWorkout : words.newWorkout}</h2>
            <Label className="sr-only" htmlFor="workout-editor-name">{copy.name}</Label>
            <Input id="workout-editor-name" className="feature-input" placeholder={copy.name} value={draft.name} maxLength={48}
              aria-invalid={nameTaken || undefined} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            {nameTaken && <p role="status">{copy.duplicateWorkout}</p>}
          </div>
          <div className="workout-editor-main">
            <WorkoutSetup workout={workout} copy={copy} locked={false} canSave={false} library={[]} showLibrary={false}
              onChange={(change) => setDraft({ ...draft, workout: { ...workout, ...change } })}
              onSave={onSaveCurrent} onDelete={onDelete} />
          </div>
          <div className="feature-panel-heading workout-plan-summary">
            <h3>{words.workoutPreview}</h3>
            {plan ? (
              <>
                <p>{words.plannedSteps(plan.phases.length)} · {copy.total} <strong>{formatTime(plan.total)}</strong></p>
                <ol className="workout-plan-stages" aria-label={words.workoutPreview}>
                  {workout.intervalStyle === "advanced"
                    ? workout.timeline.map((item) => <li key={item.id}>{item.kind === "group"
                      ? <>{copy.repeatGroup} {words.plannedRepeats(item.repeat)} <small>{item.rows.map((row) => row.title || copy.phase[row.kind]).join(" · ")}</small></>
                      : <>{item.title || copy.phase[item.kind]} <small>{item.duration}</small></>}</li>)
                    : plan.phases.map((phase, index) => <li key={index}>{copy.phase[phase.kind]} <small>{formatTime(phase.end - phase.start)}</small></li>)}
                </ol>
              </>
            ) : <p>{words.invalidWorkout}</p>}
            {locked && <p>{words.finishCurrent}</p>}
            <div className="feature-actions">
              <Button variant="outline" disabled={!plan || !name || nameTaken} onClick={() => {
                const entry = { id: draft.id ?? crypto.randomUUID(), name, workout };
                onSave(entry);
                setDraft(entry);
              }}>{draft.id ? words.saveChanges : copy.saveCurrent}</Button>
              <Button disabled={locked || !plan} onClick={() => onUse({ name: name || words.untitled, workout })}>{words.useWorkout}</Button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
