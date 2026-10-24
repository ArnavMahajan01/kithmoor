import { useLayoutEffect, useState } from "preact/hooks";
import type { JournalView } from "@bridge/journal-view";
import type { SimFeed } from "./sim-feed";
/** Queries only while open; one request at a time, discarding responses after close or world change. */
export function useJournal(feed: SimFeed | null, open: boolean): JournalView | null {
  const [result, setResult] = useState<{ feed: SimFeed; journal: JournalView } | null>(null);
  useLayoutEffect(() => {
    if (!feed?.getJournal || !open) return;
    let active = true,
      pending = false;
    const refresh = async () => {
      if (!active || pending) return;
      pending = true;
      try {
        const journal = await feed.getJournal?.();
        if (active && journal) setResult({ feed, journal });
      } catch {
        /* The client reports worker errors; keep the last valid view. */
      } finally {
        pending = false;
      }
    };
    void refresh();
    const timer = setInterval(() => {
      void refresh();
    }, 500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [feed, open]);
  return open && result?.feed === feed ? result.journal : null;
}
