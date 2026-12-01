"use client";

import { Bookmark, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Input } from "@/components/ui/input";
import type { Copy } from "@/lib/copy";
import type { SavedWorkout } from "@/lib/workout-library";

export function WorkoutLibrary({ entries, copy, locked, canSave, onSave, onLoad, onDelete }: {
  entries: SavedWorkout[]; copy: Copy; locked: boolean; canSave: boolean;
  onSave: (name: string) => void; onLoad: (entry: SavedWorkout) => void; onDelete: (id: string) => void;
}) {
  const [name, setName] = useState("");
  const trimmed = name.trim();
  const duplicate = entries.some((entry) => entry.name.toLowerCase() === trimmed.toLowerCase());
  const valid = canSave && Boolean(trimmed) && !duplicate;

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
            {entries.length === 0 ? <p className="library-empty">{copy.noWorkouts}</p> : (
              <ul className="library-list">
                {entries.map((entry) => (
                  <li key={entry.id}>
                    <div><strong>{entry.name}</strong><span>{copy[entry.workout.intervalStyle]}</span></div>
                    <Dialog.Close asChild><Button variant="outline" disabled={locked} onClick={() => onLoad(entry)}>{copy.load}</Button></Dialog.Close>
                    <ConfirmAction trigger={<Button variant="ghost">{copy.remove}</Button>} title={copy.deleteWorkout}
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
