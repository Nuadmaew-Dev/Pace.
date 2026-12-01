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

  function download(templates: SavedWorkout[], filename: string) {
    const blob = new Blob([exportWorkoutTemplates(templates)], { type: "application/json" });
    if (blob.size > maxTemplateBytes) {
      setFeedback({ message: copy.exportFailed, error: true });
      return;
    }
    setFeedback(undefined);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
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
        <Button variant="outline" disabled={importing} onClick={() => fileInput.current?.click()}><Upload />{copy.importJson}</Button>
        <Button variant="outline" disabled={!entries.length || importing}
          onClick={() => download(entries, "nuadmaew-pace-workouts.json")}><Download />{copy.exportJson}</Button>
        {selected && <Button className="selected-export" variant="outline" disabled={importing} title={copy.exportWorkout(selected.name)}
          onClick={() => download([selected], "nuadmaew-pace-workout.json")}><Download /><span>{copy.exportWorkout(selected.name)}</span></Button>}
      </div>
      {feedback && <p className={feedback.error ? "library-error" : undefined} role={feedback.error ? "alert" : "status"}>{feedback.message}</p>}
    </div>
  );
}
