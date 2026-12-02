import { invoke, isTauri } from "@tauri-apps/api/core";
import { Bell, ExternalLink } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { NotificationCopy, NotificationPreference } from "@/lib/notification-preferences";

type SystemStatus = "allowed" | "blocked" | "unavailable" | "unknown" | "checking" | "checkFailed";

export function NotificationSettings({ copy, preference, onChange, prompt = false }: {
  copy: NotificationCopy;
  preference: NotificationPreference;
  onChange: (value: NotificationPreference) => void;
  prompt?: boolean;
}) {
  const [system, setSystem] = useState<SystemStatus>("checking");
  const [error, setError] = useState(false);
  const readStatus = useCallback(async (): Promise<SystemStatus> => {
    try {
      return isTauri() ? await invoke<SystemStatus>("windows_notification_status") : "unavailable";
    } catch {
      return "checkFailed";
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function refresh() {
      const value = await readStatus();
      if (active) setSystem(value);
    }
    if (!prompt) {
      void refresh();
      window.addEventListener("focus", refresh);
    }
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, [prompt, readStatus]);

  async function openWindows() {
    setError(false);
    try {
      await invoke("open_windows_notification_settings");
    } catch {
      setError(true);
    }
  }

  if (prompt) return (
    <section className="notification-panel" aria-label={copy.prompt}>
      <strong>{copy.prompt}</strong>
      <p>{copy.description}</p>
      <div className="update-actions">
        <Button onClick={async () => {
          onChange("allowed");
          if (await readStatus() === "blocked") await openWindows();
        }}><Bell />{copy.allow}</Button>
        <Button variant="outline" onClick={() => onChange("denied")}>{copy.later}</Button>
      </div>
    </section>
  );

  const status = preference === "allowed" ? system : preference;
  return (
    <section className="notification-panel" aria-label={copy.tab}>
      <p role="status">{copy[status]}</p>
      <p>{copy.local}</p>
      {error && <p role="alert">{copy.failed}</p>}
      <div className="update-actions">
        {status !== "allowed" && (
          <Button disabled={preference === "allowed" && system === "checking"} onClick={async () => {
            setError(false);
            setSystem("checking");
            onChange("allowed");
            const next = await readStatus();
            setSystem(next);
            if (next === "blocked") await openWindows();
          }}><Bell />{preference === "ask" ? copy.allow : copy.requestAgain}</Button>
        )}
        {(system === "blocked" || system === "unknown") && <Button variant="outline" onClick={() => void openWindows()}><ExternalLink />{copy.openWindows}</Button>}
        {preference === "allowed" && <Button variant="outline" onClick={() => onChange("denied")}>{copy.off}</Button>}
      </div>
    </section>
  );
}
