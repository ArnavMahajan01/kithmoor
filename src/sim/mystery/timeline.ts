import { compareStrings } from "@shared/records";
import { compareTime } from "../clock";
import type { WorldState } from "../world";
import { playScene } from "./scene";
import type { TimelineEvent } from "./types";

// The mystery's fixed events (spec 177): things that happen on a set day whatever the villagers are doing, such as the
// bishop's agent arriving at the tavern on day 3. The tick runs them: each one happens once, at the first tick at or
// after its time, as a scene (scene.ts). A named cast arrival activates its staged actor; other events never move or decide anything for a villager.

/** Timeline events whose time has come and that haven't happened yet, by time and then id. O(T log T). */
export function dueTimelineEvents(world: WorldState): TimelineEvent[] {
  const mystery = world.mystery;
  if (mystery === null) return [];
  const done = new Set(mystery.timelineDone);
  return mystery.timeline
    .filter((event) => !done.has(event.id) && compareTime(event.at, world.time) <= 0)
    .sort((a, b) => compareTime(a.at, b.at) || compareStrings(a.id, b.id));
}

/**
 * Returns a new world where every due timeline event has happened, once each, in order: a scene now at its place
 * (what is said or seen, any change, any facts taught to whoever is there), and its id marked done. Unchanged when
 * there is no mystery or nothing is due. O(T log T + cost of the scenes).
 */
export function runTimeline(world: WorldState): WorldState {
  let next = world;
  for (const event of dueTimelineEvents(world)) {
    if (event.kind === "arrive" && event.npcId) {
      const npc = next.npcs[event.npcId];
      if (!npc) throw new Error(`Arrival names unknown villager ${event.npcId}`);
      const present = { ...npc };
      delete present.offMap;
      next = {
        ...next,
        npcs: {
          ...next.npcs,
          [event.npcId]: {
            ...present,
            location: event.locationId,
            presentSince: next.time,
            heardUpTo: next.counters.evt ?? 0,
            nextThinkAt: next.time,
          },
        },
      };
    }
    next = playScene(next, { ...event, source: "timeline" });
    const mystery = next.mystery;
    if (mystery)
      next = {
        ...next,
        mystery: { ...mystery, timelineDone: [...mystery.timelineDone, event.id] },
      };
  }
  return next;
}
