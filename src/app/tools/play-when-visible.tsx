"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Run a looping demo only while it is on screen. Offscreen it stops starting
 * new cycles, so four mocks on one page don't keep timers and re-renders
 * going for nothing. Each time it scrolls back into view it remounts (fresh
 * state), so it always replays from the first frame instead of resuming
 * from wherever it stopped.
 */
export function PlayWhenVisible({
  children,
}: {
  children: (active: boolean) => ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [entries, setEntries] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setActive(entry.isIntersecting);
        if (entry.isIntersecting) setEntries((n) => n + 1);
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref}>
      <Fragment key={entries}>{children(active)}</Fragment>
    </div>
  );
}
