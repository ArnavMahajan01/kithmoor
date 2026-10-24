import { useLayoutEffect, useState } from "preact/hooks";
import type { NpcId } from "@shared/ids";
import type { NpcMind } from "@bridge/npc-mind";
import type { SimFeed } from "./sim-feed";

/** One in-flight request per selection; late answers cannot replace a newer selection. */
export function useNpcMind(feed: SimFeed | null, id: NpcId | null): NpcMind | null {
  const [result, setResult] = useState<{ feed: SimFeed; id: NpcId; mind: NpcMind | null } | null>(
    null,
  );
  useLayoutEffect(() => {
    if (!feed?.inspectNpc || !id) return;
    let active = true;
    let pending = false;
    const refresh = async () => {
      if (!active || pending) return;
      pending = true;
      try {
        const mind = (await feed.inspectNpc?.(id)) ?? null;
        if (active) setResult({ feed, id, mind });
      } catch {
        if (active) setResult({ feed, id, mind: null });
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
  }, [feed, id]);
  return result?.feed === feed && result.id === id ? result.mind : null;
}
