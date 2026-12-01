import { History, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import type { Copy } from "@/lib/copy";
import type { PagesCopy } from "@/lib/pages-copy";
import { formatMilliseconds, formatTime } from "@/lib/timing";
import type { HistoryEntry } from "@/lib/workout-history";

export function HistoryPage({ entries, copy, words, locale, locked, onUse, onDelete }: {
  entries: HistoryEntry[]; copy: Copy; words: PagesCopy; locale: string; locked: boolean;
  onUse: (entry: HistoryEntry) => void; onDelete: (id: string) => void;
}) {
  const dates = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
  return (
    <>
      <div className="feature-heading"><div><h1>{words.history}</h1><p>{words.historyIntro}</p></div></div>
      {locked && <p className="feature-notice">{words.finishCurrent}</p>}
      <section className="feature-panel history-panel" aria-label={words.history}>
        {!entries.length ? <div className="feature-empty"><History size={21} /><p>{words.noHistory}</p></div> : (
          <ul className="history-list">
            {entries.map((entry) => (
              <li key={entry.id} className="history-row">
                <div className="history-workout"><strong>{entry.name}</strong><time dateTime={new Date(entry.startedAt).toISOString()}>{dates.format(entry.startedAt)}</time></div>
                <div className="history-time"><strong>{formatTime(entry.elapsed)}{formatMilliseconds(entry.elapsed)}</strong><small>{words.actualTime}</small></div>
                <span className="history-result" data-result={entry.result}>{words[entry.result]}</span>
                <div className="feature-actions">
                  <Button variant="outline" disabled={locked} onClick={() => onUse(entry)}><RotateCcw />{words.repeatWorkout}</Button>
                  <ConfirmAction trigger={<Button variant="ghost" size="icon" aria-label={copy.remove}><Trash2 /></Button>}
                    title={words.historyRemove} description={words.historyRemoveNote} cancel={copy.cancel}
                    confirm={copy.remove} onConfirm={() => onDelete(entry.id)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
