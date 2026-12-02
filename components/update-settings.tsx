import { invoke, isTauri } from "@tauri-apps/api/core";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { Download, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { Copy } from "@/lib/copy";

type Status = "loading" | "unconfigured" | "idle" | "checking" | "current" | "available" | "installing" | "error" | "installError";

export function UpdateSettings({ version, copy, timerActive, onInstallingChange }: {
  version: string;
  copy: Copy["updates"];
  timerActive: boolean;
  onInstallingChange: (installing: boolean) => void;
}) {
  const [status, setStatus] = useState<Status>("loading");
  const [latest, setLatest] = useState("");
  const [progress, setProgress] = useState<number | undefined>();
  const available = useRef<Update | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    let cancelled = false;
    async function loadStatus() {
      try {
        const ready = isTauri() && await invoke<boolean>("updates_configured");
        if (!cancelled) setStatus(ready ? "idle" : "unconfigured");
      } catch {
        if (!cancelled) setStatus("error");
      }
    }
    void loadStatus();
    return () => {
      cancelled = true;
      mounted.current = false;
      void available.current?.close().catch(() => {});
      available.current = null;
    };
  }, []);

  async function checkVersion() {
    setStatus("checking");
    await available.current?.close().catch(() => {});
    available.current = null;
    try {
      const result = await check({ timeout: 12_000 });
      if (!mounted.current) {
        await result?.close().catch(() => {});
        return;
      }
      available.current = result;
      if (result) setLatest(result.version);
      setStatus(result ? "available" : "current");
    } catch {
      if (mounted.current) setStatus("error");
    }
  }

  async function install() {
    const update = available.current;
    if (!update || timerActive || status === "installing") return;
    onInstallingChange(true);
    setStatus("installing");
    setProgress(undefined);
    let size: number | undefined;
    let received = 0;
    try {
      // On Windows the verified installer takes over and relaunches the app.
      await update.downloadAndInstall((event) => {
        if (event.event === "Started") size = event.data.contentLength;
        if (event.event === "Progress" && size) {
          received += event.data.chunkLength;
          setProgress(Math.min(100, Math.round(received / size * 100)));
        }
      }, { timeout: 120_000 });
    } catch {
      setStatus("installError");
      onInstallingChange(false);
    }
  }

  const hasUpdate = status === "available" || status === "installError";
  const message = hasUpdate ? copy.available(latest) : status === "idle" ? "" : copy[status];
  return (
    <div className="update-settings">
      <div className="update-version"><span>{copy.currentVersion}</span><strong>v{version}</strong></div>
      {message && <p role="status">{message}</p>}
      {status === "installError" && <p role="alert">{copy.installError}</p>}
      {status === "installing" && <Progress aria-label={copy.installing} value={progress} />}
      {hasUpdate && <p>{timerActive ? copy.timerActive : copy.restartNote}</p>}
      <div className="update-actions">
        <Button variant="outline" disabled={["loading", "unconfigured", "checking", "installing"].includes(status)} onClick={() => void checkVersion()}>
          <RefreshCw />{copy.check}
        </Button>
        {hasUpdate && <Button disabled={timerActive} onClick={() => void install()}><Download />{copy.install}</Button>}
      </div>
    </div>
  );
}
