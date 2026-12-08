"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";

// Sends a heartbeat every N seconds while the user is authenticated, page visible
export function usePresenceHeartbeat(intervalMs: number = 60_000) {
  const { status } = useSession();

  useEffect(() => {
    if (status !== "authenticated") return;

    let isCancelled = false;
    let timer: number | undefined;

    const tick = async () => {
      try {
        await fetch("/api/heartbeat", { method: "POST" });
      } catch (_) {
        // Ignore transient network errors
      }
    };

    const start = () => {
      // Immediate ping on mount
      tick();
      // Schedule periodic pings
      timer = window.setInterval(() => {
        if (document.visibilityState === "visible" && !isCancelled) {
          tick();
        }
      }, intervalMs);
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        tick();
      }
    };

    start();
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleVisibility);

    return () => {
      isCancelled = true;
      if (timer) window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleVisibility);
    };
  }, [status, intervalMs]);
}


