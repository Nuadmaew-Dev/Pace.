import { invoke, isTauri } from "@tauri-apps/api/core";
import { Download, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Copy } from "@/lib/copy";
import { exportWorkoutTemplates, maxTemplateBytes, parseWorkoutTemplates, type SavedWorkout, type TemplateWorkout } from "@/lib/workout-library";

export function WorkoutTemplateActions({ entries, selected, copy, onImport }: {
  entries: SavedWorkout[]; selected?: SavedWorkout; copy: Copy; onImport: (entries: TemplateWorkout[]) => void;
}) {
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; error: boolean }>();
  const fileInput = useRef<HTMLInputElement>(null);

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

  async function download(templates: SavedWorkout[], all: boolean) {
    const json = exportWorkoutTemplates(templates);
    const blob = new Blob([json], { type: "application/json" });
    if (blob.size > maxTemplateBytes) {
      setFeedback({ message: copy.exportTooLarge, error: true });
      return;
    }
    setFeedback(undefined);
    if (isTauri()) {
      setExporting(true);
      try {
        if (await invoke<boolean>("save_workout_export", { json, all })) {
          setFeedback({ message: copy.exportSaved, error: false });
        }
      } catch {
        setFeedback({ message: copy.exportFailed, error: true });
      } finally {
        setExporting(false);
      }
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = all ? "nuadmaew-pace-workouts.json" : "nuadmaew-pace-workout.json";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="workout-transfers">
      <div className="library-transfer">
        <Input ref={fileInput} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-label={copy.importJson}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file && !importing) void importFile(file);
          }} />
        <Button variant="outline" disabled={importing || exporting} onClick={() => fileInput.current?.click()}><Upload />{copy.importJson}</Button>
        <Button variant="outline" disabled={!entries.length || importing || exporting}
          onClick={() => void download(entries, true)}><Download />{copy.exportJson}</Button>
        {selected && <Button className="selected-export" variant="outline" disabled={importing || exporting} title={copy.exportWorkout(selected.name)}
          onClick={() => void download([selected], false)}><Download /><span>{copy.exportWorkout(selected.name)}</span></Button>}
      </div>
      {feedback && <p className={feedback.error ? "library-error" : undefined} role={feedback.error ? "alert" : "status"}>{feedback.message}</p>}
    </div>
  );
}
