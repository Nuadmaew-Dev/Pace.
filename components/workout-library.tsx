"use client";

import { Bookmark, Download, Upload, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Input } from "@/components/ui/input";
import type { Copy } from "@/lib/copy";
import { exportWorkoutTemplates, maxTemplateBytes, parseWorkoutTemplates, type SavedWorkout, type TemplateWorkout, type Workout } from "@/lib/workout-library";

export function WorkoutLibrary({ entries, copy, locked, canSave, onSave, onLoad, onDelete, onImport }: {
  entries: SavedWorkout[]; copy: Copy; locked: boolean; canSave: boolean;
  onSave: (name: string) => void; onLoad: (workout: Workout) => void; onDelete: (id: string) => void;
  onImport: (entries: TemplateWorkout[]) => void;
}) {
  const [name, setName] = useState("");
  const [importing, setImporting] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; error: boolean }>();
  const fileInput = useRef<HTMLInputElement>(null);
  const trimmed = name.trim();
  const duplicate = entries.some((entry) => entry.name.toLowerCase() === trimmed.toLowerCase());
  const valid = canSave && Boolean(trimmed) && !duplicate && !importing;

  async function importFile(file: File) {
    if (file.size > maxTemplateBytes) {
      setFeedback({ message: copy.templateTooLarge, error: true });
      return;
    }
    setImporting(true);
    try {
      const templates = parseWorkoutTemplates(await file.text());
      onImport(templates);
      setFeedback({ message: copy.importedWorkouts(templates.length), error: false });
    } catch {
      setFeedback({ message: copy.invalidTemplate, error: true });
    } finally {
      setImporting(false);
    }
  }

  function exportEntries(templates: TemplateWorkout[]) {
    const blob = new Blob([exportWorkoutTemplates(templates)], { type: "application/json" });
    if (blob.size > maxTemplateBytes) {
      setFeedback({ message: copy.exportFailed, error: true });
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = templates.length === 1 ? "nuadmaew-pace-workout.json" : "nuadmaew-pace-workouts.json";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <Dialog.Root>
      <Dialog.Trigger asChild><Button variant="outline" className="library-trigger"><Bookmark />{copy.library}</Button></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="settings-dialog library-dialog">
          <div className="dialog-heading">
            <span className="section-icon"><Bookmark size={19} /></span>
            <div><Dialog.Title>{copy.library}</Dialog.Title><Dialog.Description>{copy.libraryHint}</Dialog.Description></div>
            <Dialog.Close asChild><Button size="icon" variant="ghost" aria-label={copy.done}><X /></Button></Dialog.Close>
          </div>
          <div className="dialog-body">
            <form className="library-form" onSubmit={(event) => {
              event.preventDefault();
              if (valid) { onSave(trimmed); setName(""); }
            }}>
              <Input aria-label={copy.name} placeholder={copy.name} value={name} maxLength={48} aria-invalid={duplicate || undefined}
                onChange={(event) => setName(event.target.value)} />
              <Button type="submit" disabled={!valid}>{copy.saveCurrent}</Button>
            </form>
            {duplicate && <p role="status">{copy.duplicateWorkout}</p>}
            {!canSave && <p>{copy.setDurations}</p>}
            {locked && <p>{copy.libraryLocked}</p>}
            <div className="library-transfer">
              <Input ref={fileInput} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-label={copy.importJson}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file && !importing) void importFile(file);
                }} />
              <Button variant="outline" disabled={importing} onClick={() => fileInput.current?.click()}><Upload />{copy.importJson}</Button>
              <Button variant="outline" disabled={!entries.length || importing} onClick={() => exportEntries(entries)}><Download />{copy.exportJson}</Button>
            </div>
            {feedback && <p className={feedback.error ? "library-error" : undefined} role={feedback.error ? "alert" : "status"}>{feedback.message}</p>}
            {entries.length === 0 ? <p className="library-empty">{copy.noWorkouts}</p> : (
              <ul className="library-list">
                {entries.map((entry) => (
                  <li key={entry.id}>
                    <div><strong>{entry.name}</strong><span>{copy[entry.workout.intervalStyle]}</span></div>
                    <Dialog.Close asChild><Button variant="outline" disabled={locked || importing} onClick={() => onLoad(entry.workout)}>{copy.load}</Button></Dialog.Close>
                    <Button size="icon" variant="ghost" disabled={importing} title={copy.exportWorkout(entry.name)} aria-label={copy.exportWorkout(entry.name)} onClick={() => exportEntries([entry])}><Download /></Button>
                    <ConfirmAction trigger={<Button variant="ghost" disabled={importing}>{copy.remove}</Button>} title={copy.deleteWorkout}
                      description={copy.deleteWorkoutNote} cancel={copy.cancel} confirm={copy.remove} onConfirm={() => onDelete(entry.id)} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
