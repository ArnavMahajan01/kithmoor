import { createContext, type ComponentChildren } from "preact";
import { useContext, useEffect, useRef, useState } from "preact/hooks";
import type { RenderSnapshot } from "@bridge/render-snapshot";
import type { PlayerCommand } from "@sim/player/commands";
import type { WorldEvent } from "@sim/events";
import type { SimFeed } from "./sim-feed";

// Giving the overlay the sim (spec 264): mount.tsx provides a `SimFeed` through a Preact context, and these hooks are
// the only way components read the village or act in it. No component reaches the worker or the client directly.

const SimFeedContext = createContext<SimFeed | null>(null);

export function SimProvider(props: { feed: SimFeed | null; children?: ComponentChildren }) {
  return <SimFeedContext.Provider value={props.feed}>{props.children}</SimFeedContext.Provider>;
}

/** The feed, or null while no world is running (the title screen, tests). */
export function useSimFeed(): SimFeed | null {
  return useContext(SimFeedContext);
}

/** The newest render snapshot, or null before the first. The component re-renders when a new one arrives. */
export function useSnapshot(): RenderSnapshot | null {
  return useSimFeed()?.snapshot.value ?? null;
}

/**
 * The events that pass `filter` since the component mounted, oldest first, at most `limit` (the newest are kept).
 * Re-renders when a matching one arrives. `filter` may change every render without resubscribing.
 * Time O(batch) per batch, space O(limit).
 */
export function useSimEvents(
  filter: (event: WorldEvent) => boolean,
  limit = 50,
): readonly WorldEvent[] {
  const feed = useSimFeed();
  const [events, setEvents] = useState<readonly WorldEvent[]>([]);
  const latest = useRef(filter);
  latest.current = filter;
  useEffect(() => {
    if (!feed) return undefined;
    return feed.onEvents((batch) => {
      const matching = batch.filter((event) => latest.current(event));
      if (matching.length === 0) return;
      setEvents((before) => [...before, ...matching].slice(-limit));
    });
  }, [feed, limit]);
  return events;
}

/** Sends a player command to the sim; does nothing while no world is running. */
export function useSend(): (command: PlayerCommand) => void {
  const feed = useSimFeed();
  return (command) => feed?.send(command);
}
