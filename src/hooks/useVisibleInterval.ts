"use client";

import { useEffect, useEffectEvent } from "react";

/**
 * Run `tick` every `delayMs` while `enabled` and the tab is visible.
 *
 * Polling a hidden tab burns battery and server requests for updates nobody
 * sees, so the interval stops on `visibilitychange` and, on return, ticks once
 * right away (the data is probably stale) before resuming. `tick` always sees
 * the latest props through an Effect Event, so changing it never restarts the
 * interval. Its `signal` is aborted when polling stops, so an in-flight
 * request can be cancelled and a late response ignored.
 *
 * An async `tick` never overlaps itself: a beat that comes while the previous
 * one is still running is skipped. Requests don't pile up on a slow network,
 * and each tick starts from the state the previous one left.
 */
export function useVisibleInterval(
  tick: (signal: AbortSignal) => void | Promise<void>,
  delayMs: number,
  enabled: boolean,
): void {
  const onTick = useEffectEvent(tick);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setInterval> | null = null;
    let running = false;

    const run = async () => {
      if (running) return;
      running = true;
      try {
        await onTick(controller.signal);
      } finally {
        running = false;
      }
    };
    const start = () => {
      timer ??= setInterval(run, delayMs);
    };
    const stop = () => {
      if (timer !== null) clearInterval(timer);
      timer = null;
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        stop();
      } else {
        void run();
        start();
      }
    };

    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      stop();
      controller.abort();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [enabled, delayMs]);
}
