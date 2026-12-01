"use client";

import { useEffect } from "react";

export function useScreenWakeLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !navigator.wakeLock) return;
    let stopped = false;
    let pending = false;
    let sentinel: WakeLockSentinel | undefined;

    async function acquire() {
      if (document.visibilityState !== "visible" || pending || (sentinel && !sentinel.released)) return;
      pending = true;
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (stopped || document.visibilityState !== "visible") await lock.release();
        else sentinel = lock;
      } catch {
        // The OS can deny wake locks when conserving power.
      } finally {
        pending = false;
      }
    }

    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", acquire);
      void sentinel?.release().catch(() => {});
    };
  }, [enabled]);
}
